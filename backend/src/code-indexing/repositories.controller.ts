import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { RepositoryAnalysisService } from './repository-analysis.service';
import type { RepositoryAnalysis } from './utils/types';

@Controller('repositories')
export class RepositoriesController {
  constructor(private readonly analysis: RepositoryAnalysisService) {}

  @Post('analyze')
  analyze(@Body() body: unknown): Promise<RepositoryAnalysis> {
    if (
      typeof body !== 'object' ||
      body === null ||
      !('owner' in body) ||
      !('repo' in body) ||
      typeof body.owner !== 'string' ||
      typeof body.repo !== 'string' ||
      !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(body.owner) ||
      !/^[a-zA-Z0-9_.-]{1,100}$/.test(body.repo) ||
      body.repo === '.' ||
      body.repo === '..'
    ) {
      throw new BadRequestException(
        'Provide a valid GitHub owner and repository name',
      );
    }

    return this.analysis.analyze(body.owner, body.repo);
  }
}
