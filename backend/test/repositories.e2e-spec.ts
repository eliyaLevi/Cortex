import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { CodeIndexingModule } from '../src/code-indexing/code-indexing.module';

describe('RepositoriesController (e2e)', () => {
  let app: INestApplication<App>;
  const commit = 'a'.repeat(40);
  const tree = 'b'.repeat(40);
  const blob = 'c'.repeat(40);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [CodeIndexingModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('fetches a public repository at a fixed commit and returns its AST chunks', async () => {
    const text = 'const x = 1;\nfunction getX() { return x; }';
    const fetchMock = jest.spyOn(global, 'fetch');
    fetchMock
      .mockResolvedValueOnce(
        Response.json({ private: false, default_branch: 'main' }),
      )
      .mockResolvedValueOnce(
        Response.json({ sha: commit, commit: { tree: { sha: tree } } }),
      )
      .mockResolvedValueOnce(
        Response.json({
          truncated: false,
          tree: [
            {
              type: 'blob',
              path: 'src/test.ts',
              sha: blob,
              size: Buffer.byteLength(text),
            },
            { type: 'blob', path: 'README.md', sha: blob, size: 3 },
            {
              type: 'blob',
              path: 'node_modules/ignored.js',
              sha: blob,
              size: 3,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        Response.json({
          encoding: 'base64',
          content: Buffer.from(text).toString('base64'),
          size: Buffer.byteLength(text),
        }),
      );

    await request(app.getHttpServer())
      .post('/repositories/analyze')
      .send({ owner: 'example', repo: 'project' })
      .expect(201)
      .expect({
        owner: 'example',
        repo: 'project',
        branch: 'main',
        commit,
        fileCount: 1,
        chunks: [
          {
            path: 'src/test.ts',
            startLine: 1,
            endLine: 1,
            text: 'const x = 1;',
          },
          {
            path: 'src/test.ts',
            startLine: 2,
            endLine: 2,
            text: 'function getX() { return x; }',
          },
        ],
      });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls[2][0]).toBe(
      `https://api.github.com/repos/example/project/git/trees/${tree}?recursive=1`,
    );
  });

  it('rejects invalid names without contacting GitHub', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    await request(app.getHttpServer())
      .post('/repositories/analyze')
      .send({ owner: '../example', repo: 'project' })
      .expect(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a missing repository and GitHub rate limits', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));
    await request(app.getHttpServer())
      .post('/repositories/analyze')
      .send({ owner: 'example', repo: 'project' })
      .expect(404);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 403 }));
    await request(app.getHttpServer())
      .post('/repositories/analyze')
      .send({ owner: 'example', repo: 'project' })
      .expect(503);
  });

  it('rejects truncated trees rather than returning an incomplete result', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    fetchMock
      .mockResolvedValueOnce(
        Response.json({ private: false, default_branch: 'main' }),
      )
      .mockResolvedValueOnce(
        Response.json({ sha: commit, commit: { tree: { sha: tree } } }),
      )
      .mockResolvedValueOnce(Response.json({ truncated: true, tree: [] }));
    await request(app.getHttpServer())
      .post('/repositories/analyze')
      .send({ owner: 'example', repo: 'project' })
      .expect(400);
  });
});
