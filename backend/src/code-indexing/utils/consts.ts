export const EXCLUDED_DIRECTORIES = ['node_modules', 'dist', 'vendor', '.git'];

export const MAX_FILES = 80;

export const MAX_FILE_BYTES = 100_000;

export const MAX_TOTAL_FILE_BYTES = 1_000_000;

export const MAX_GITHUB_RESPONSE_BYTES = 8_000_000;

export const GITHUB_API_URL = 'https://api.github.com';

export const GITHUB_REQUEST_TIMEOUT_MS = 15_000;

export const GITHUB_HEADERS = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'Cortex-Code-Indexer',
  'X-GitHub-Api-Version': '2022-11-28',
};
