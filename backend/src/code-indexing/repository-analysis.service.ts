import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { CodeChunkerService } from '../code-chunker/code-chunker.service';
import type { CodeChunk } from '../code-chunker/utils/types';
import {
  EXCLUDED_DIRECTORIES,
  GITHUB_API_URL,
  GITHUB_HEADERS,
  GITHUB_REQUEST_TIMEOUT_MS,
  MAX_FILE_BYTES,
  MAX_FILES,
  MAX_GITHUB_RESPONSE_BYTES,
  MAX_TOTAL_FILE_BYTES,
} from './utils/consts';
import { isRecord, isSha } from './utils/helpers';
import type { RepositoryAnalysis, TreeEntry } from './utils/types';

@Injectable()
export class RepositoryAnalysisService {
  constructor(private readonly chunker: CodeChunkerService) {}

  async analyze(owner: string, repo: string): Promise<RepositoryAnalysis> {
    const root = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const repository = await this.getGitHub(root, true);
    if (
      !isRecord(repository) ||
      repository.private !== false ||
      typeof repository.default_branch !== 'string' ||
      !repository.default_branch
    ) {
      throw new BadGatewayException(
        'GitHub returned invalid public repository data',
      );
    }
    const branch = repository.default_branch;
    const commitData = await this.getGitHub(
      `${root}/commits/${encodeURIComponent(branch)}`,
    );
    if (
      !isRecord(commitData) ||
      !isSha(commitData.sha) ||
      !isRecord(commitData.commit) ||
      !isRecord(commitData.commit.tree) ||
      !isSha(commitData.commit.tree.sha)
    ) {
      throw new BadGatewayException('GitHub returned invalid commit data');
    }
    const commit = commitData.sha;
    const tree = await this.getGitHub(
      `${root}/git/trees/${commitData.commit.tree.sha}?recursive=1`,
    );
    if (
      !isRecord(tree) ||
      !Array.isArray(tree.tree) ||
      typeof tree.truncated !== 'boolean'
    ) {
      throw new BadGatewayException('GitHub returned invalid file tree data');
    }
    if (tree.truncated) {
      throw new BadRequestException(
        'Repository file tree is too large to analyze',
      );
    }

    const files: TreeEntry[] = [];
    for (const entry of tree.tree as unknown[]) {
      if (
        !isRecord(entry) ||
        entry.type !== 'blob' ||
        typeof entry.path !== 'string'
      ) {
        continue;
      }
      if (
        entry.path
          .split('/')
          .some((part) => EXCLUDED_DIRECTORIES.includes(part)) ||
        !this.chunker.supportsFile(entry.path)
      ) {
        continue;
      }
      if (
        !isSha(entry.sha) ||
        typeof entry.size !== 'number' ||
        !Number.isSafeInteger(entry.size) ||
        entry.size < 0
      ) {
        throw new BadGatewayException(
          'GitHub returned invalid source file metadata',
        );
      }
      files.push({ path: entry.path, sha: entry.sha, size: entry.size });
    }

    if (
      files.length > MAX_FILES ||
      files.some((file) => file.size > MAX_FILE_BYTES) ||
      files.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_FILE_BYTES
    ) {
      throw new BadRequestException(
        'Repository exceeds the analysis limits: 80 files, 100 KB per file, 1 MB total',
      );
    }

    const chunks: CodeChunk[] = [];
    for (const file of files) {
      const blob = await this.getGitHub(`${root}/git/blobs/${file.sha}`);
      if (
        !isRecord(blob) ||
        blob.encoding !== 'base64' ||
        typeof blob.content !== 'string' ||
        blob.size !== file.size
      ) {
        throw new BadGatewayException(
          'GitHub returned invalid source file content',
        );
      }
      const bytes = Buffer.from(blob.content, 'base64');
      if (bytes.length !== file.size) {
        throw new BadGatewayException(
          'GitHub source file size does not match its metadata',
        );
      }
      let text: string;
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch {
        throw new BadRequestException(
          `Source file is not valid UTF-8: ${file.path}`,
        );
      }
      chunks.push(...this.chunker.chunkFile(file.path, text));
    }
    return { owner, repo, branch, commit, fileCount: files.length, chunks };
  }

  private async getGitHub(
    path: string,
    repositoryLookup = false,
  ): Promise<unknown> {
    let response: Response;
    try {
      response = await fetch(`${GITHUB_API_URL}${path}`, {
        headers: GITHUB_HEADERS,
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
        redirect: 'error',
      });
    } catch (error) {
      throw new ServiceUnavailableException('Could not reach the GitHub API', {
        cause: error,
      });
    }
    if (response.status === 404 && repositoryLookup) {
      throw new NotFoundException('Public repository not found on GitHub');
    }
    if (response.status === 403 || response.status === 429) {
      throw new ServiceUnavailableException(
        'GitHub access denied or API rate limit reached',
      );
    }
    if (!response.ok) {
      throw new BadGatewayException(
        `GitHub API returned HTTP ${response.status}`,
      );
    }
    const length = Number(response.headers.get('content-length'));
    if (length > MAX_GITHUB_RESPONSE_BYTES) {
      throw new BadGatewayException('GitHub API response is too large');
    }
    if (!response.body) {
      throw new BadGatewayException('GitHub API returned an empty response');
    }
    const reader = response.body.getReader();
    const parts: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_GITHUB_RESPONSE_BYTES) {
        await reader.cancel();
        throw new BadGatewayException('GitHub API response is too large');
      }
      parts.push(value);
    }
    try {
      return JSON.parse(Buffer.concat(parts).toString('utf8')) as unknown;
    } catch (error) {
      throw new BadGatewayException('GitHub API returned invalid JSON', {
        cause: error,
      });
    }
  }
}
