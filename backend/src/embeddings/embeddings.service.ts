import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  EMBEDDING_TIMEOUT_MS,
  OPENAI_EMBED_URL,
} from './utils/consts';
import { isNumberVector } from './utils/helpers';
import type { EmbeddingResult } from './utils/types';

@Injectable()
export class EmbeddingsService {
  constructor(private readonly config: ConfigService) {}

  async embed(text: string): Promise<EmbeddingResult> {
    const apiKey = this.config.get<string>('OPENAI_API_KEY')?.trim();
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'OPENAI_API_KEY is not configured in the backend environment.',
      );
    }

    let response: Response;
    try {
      response = await fetch(OPENAI_EMBED_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: EMBEDDING_MODEL,
          input: text,
          encoding_format: 'float',
        }),
        signal: AbortSignal.timeout(EMBEDDING_TIMEOUT_MS),
        redirect: 'error',
      });
    } catch (error) {
      throw new ServiceUnavailableException('Cannot reach the OpenAI API.', {
        cause: error,
      });
    }

    if (response.status === 401 || response.status === 403) {
      throw new ServiceUnavailableException(
        'OpenAI authentication or access failed. Check the API key and permissions.',
      );
    }
    if (response.status === 400) {
      throw new BadRequestException(
        'OpenAI rejected the input. It may exceed the model token limit.',
      );
    }
    if (response.status === 429) {
      throw new ServiceUnavailableException(
        'OpenAI rate limit or quota exceeded. Check your usage and billing.',
      );
    }
    if (!response.ok) {
      throw new BadGatewayException(
        `OpenAI API returned HTTP ${response.status}`,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      throw new BadGatewayException('OpenAI returned invalid JSON', {
        cause: error,
      });
    }
    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('data' in payload) ||
      !Array.isArray(payload.data) ||
      payload.data.length !== 1 ||
      !('model' in payload) ||
      typeof payload.model !== 'string' ||
      payload.model !== EMBEDDING_MODEL
    ) {
      throw new BadGatewayException('OpenAI returned an invalid embedding');
    }

    const item: unknown = payload.data[0];
    if (
      typeof item !== 'object' ||
      item === null ||
      !('embedding' in item) ||
      !('index' in item) ||
      item.index !== 0 ||
      !isNumberVector(item.embedding) ||
      item.embedding.length !== EMBEDDING_DIMENSIONS
    ) {
      throw new BadGatewayException('OpenAI returned an invalid embedding');
    }
    return { model: payload.model, embedding: item.embedding };
  }
}
