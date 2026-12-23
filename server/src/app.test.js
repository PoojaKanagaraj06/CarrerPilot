import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from './app.js';

describe('CORS', () => {
  afterAll(async () => {
    const { disconnectDB } = await import('./config/db.js');
    await disconnectDB();
  });

  it('allows the deployed frontend to preflight login requests', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'https://carrerpilotfd.vercel.app')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(
      'https://carrerpilotfd.vercel.app'
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-allow-methods']).toContain('POST');
  });
});
