import type { CodeChunk } from '../../code-chunker/utils/types';

export type RepositoryAnalysis = {
  owner: string;
  repo: string;
  branch: string;
  commit: string;
  fileCount: number;
  chunks: CodeChunk[];
};

export type TreeEntry = { path: string; sha: string; size: number };
