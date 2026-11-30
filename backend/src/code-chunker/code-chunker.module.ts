import { Module } from '@nestjs/common';
import { CodeChunkerService } from './code-chunker.service';

@Module({
  providers: [CodeChunkerService],
  exports: [CodeChunkerService],
})
export class CodeChunkerModule {}
