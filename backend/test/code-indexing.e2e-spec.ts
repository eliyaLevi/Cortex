import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { CodeIndexingModule } from '../src/code-indexing/code-indexing.module';

describe('CodeIndexingController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [CodeIndexingModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns AST chunks and their source lines', async () => {
    await request(app.getHttpServer())
      .post('/code-indexing/chunks')
      .send({
        filePath: 'example.ts',
        text: 'const x = 1;\n\nfunction getX() {\n  return x;\n}',
      })
      .expect(201)
      .expect({
        chunks: [
          {
            path: 'example.ts',
            startLine: 1,
            endLine: 1,
            text: 'const x = 1;',
          },
          {
            path: 'example.ts',
            startLine: 3,
            endLine: 5,
            text: 'function getX() {\n  return x;\n}',
          },
        ],
      });
  });

  it('rejects invalid input and unsupported file types', async () => {
    await request(app.getHttpServer())
      .post('/code-indexing/chunks')
      .send({ filePath: 'example.ts', text: 5 })
      .expect(400);
    await request(app.getHttpServer())
      .post('/code-indexing/chunks')
      .send({ filePath: 'example.png', text: 'data' })
      .expect(400);
  });
});
