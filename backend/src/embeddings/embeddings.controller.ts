import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { EmbeddingsService } from './embeddings.service';
import { MAX_INPUT_LENGTH } from './utils/consts';
import type { EmbeddingResult } from './utils/types';

@Controller('embeddings')
export class EmbeddingsController {
  constructor(private readonly embeddings: EmbeddingsService) {}

  @Post()
  embed(
    @Body() body: unknown,
    @Req() request: Request,
  ): Promise<EmbeddingResult> {
    if (
      !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(
        request.socket.remoteAddress ?? '',
      )
    ) {
      throw new ForbiddenException(
        'Embeddings are available only from localhost.',
      );
    }
    if (
      typeof body !== 'object' ||
      body === null ||
      !('text' in body) ||
      typeof body.text !== 'string' ||
      !body.text.trim() ||
      body.text.length > MAX_INPUT_LENGTH
    ) {
      throw new BadRequestException(
        `text must be a non-empty string of at most ${MAX_INPUT_LENGTH} characters`,
      );
    }
    return this.embeddings.embed(body.text);
  }
}
