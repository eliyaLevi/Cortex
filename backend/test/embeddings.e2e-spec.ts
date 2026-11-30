import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { EmbeddingsModule } from '../src/embeddings/embeddings.module';

describe('EmbeddingsController (e2e)', () => {
  let app: INestApplication<App>;
  const config = { get: jest.fn() };
  const vector = Array<number>(1536).fill(0.125);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [EmbeddingsModule],
    })
      .overrideProvider(ConfigService)
      .useValue(config)
      .compile();
    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => config.get.mockReturnValue('test-key'));
  afterEach(() => {
    jest.restoreAllMocks();
    config.get.mockReset();
  });
  afterAll(async () => app.close());

  it('sends the supplied text to OpenAI and returns its embedding', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValueOnce(
      Response.json({
        model: 'text-embedding-3-small',
        data: [{ index: 0, embedding: vector }],
      }),
    );
    await request(app.getHttpServer())
      .post('/embeddings')
      .send({ text: 'sample text' })
      .expect(201)
      .expect({ model: 'text-embedding-3-small', embedding: vector });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.openai.com/v1/embeddings',
      expect.objectContaining({
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-key',
        },
        body: JSON.stringify({
          model: 'text-embedding-3-small',
          input: 'sample text',
          encoding_format: 'float',
        }),
      }),
    );
  });

  it('rejects invalid input and missing credentials without contacting OpenAI', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    await request(app.getHttpServer())
      .post('/embeddings')
      .send({ text: ' ' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/embeddings')
      .send({ text: 'x'.repeat(20_001) })
      .expect(400);
    config.get.mockReturnValue(undefined);
    await request(app.getHttpServer())
      .post('/embeddings')
      .send({ text: 'test' })
      .expect(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports OpenAI failures and rejects invalid vectors', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
    await request(app.getHttpServer())
      .post('/embeddings')
      .send({ text: 'test' })
      .expect(503);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 429 }));
    await request(app.getHttpServer())
      .post('/embeddings')
      .send({ text: 'test' })
      .expect(503);
    fetchMock.mockResolvedValueOnce(
      Response.json({
        model: 'text-embedding-3-small',
        data: [{ index: 0, embedding: [0.2] }],
      }),
    );
    await request(app.getHttpServer())
      .post('/embeddings')
      .send({ text: 'test' })
      .expect(502);
  });

  it('reports network and input limit errors', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    fetchMock.mockRejectedValueOnce(new Error('connection refused'));
    await request(app.getHttpServer())
      .post('/embeddings')
      .send({ text: 'test' })
      .expect(503);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 400 }));
    await request(app.getHttpServer())
      .post('/embeddings')
      .send({ text: 'test' })
      .expect(400);
  });
});
