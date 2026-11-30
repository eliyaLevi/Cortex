import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import {
  CodeChunkerService,
  UnsupportedSourceFileError,
} from '../code-chunker/code-chunker.service';
import type { CodeChunk } from '../code-chunker/utils/types';

@Controller('code-indexing')
export class CodeIndexingController {
  constructor(private readonly chunker: CodeChunkerService) {}

  @Post('chunks')
  chunkFile(@Body() body: unknown): { chunks: CodeChunk[] } {
    if (
      typeof body !== 'object' ||
      body === null ||
      !('filePath' in body) ||
      !('text' in body) ||
      typeof body.filePath !== 'string' ||
      !body.filePath.trim() ||
      body.filePath.length > 1024 ||
      typeof body.text !== 'string'
    ) {
      throw new BadRequestException(
        'filePath must be a non-empty string of at most 1024 characters and text must be a string',
      );
    }

    try {
      return { chunks: this.chunker.chunkFile(body.filePath, body.text) };
    } catch (error) {
      if (error instanceof UnsupportedSourceFileError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}
