import { Module } from '@nestjs/common';
import { CodeChunkerModule } from '../code-chunker/code-chunker.module';
import { CodeIndexingController } from './code-indexing.controller';
import { RepositoriesController } from './repositories.controller';
import { RepositoryAnalysisService } from './repository-analysis.service';

@Module({
  imports: [CodeChunkerModule],
  controllers: [CodeIndexingController, RepositoriesController],
  providers: [RepositoryAnalysisService],
  exports: [CodeChunkerModule],
})
export class CodeIndexingModule {}
