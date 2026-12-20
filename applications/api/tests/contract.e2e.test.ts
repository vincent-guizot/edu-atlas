import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Client } from 'pg';
import { Sequelize } from 'sequelize-typescript';
import request = require('supertest');
import { AppModule } from '../src/app.module';
import { ResponseTransformInterceptor } from '../src/common/response.interceptor';
import { GlobalHttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { enrichOpenApiDocument } from '../src/common/swagger/openapi-enricher';
import { applyMigrations, getSequelizeInstance } from '../src/database/scripts/migrate';
import { getPgClientConfig } from '../src/database/scripts/db-config';
import { seedAllDemoData } from '../src/database/seeders/card-demo';
import { DEFAULT_SEED_PASSWORD, DEFAULT_SEED_USERS } from '../src/constants';

const runDbTests = process.env.SKIP_DB_E2E !== 'true' ? describe : describe.skip;

runDbTests('EduAtlas Contract Kit E2E (6-key envelope, Auth, RBAC, Observability)', () => {
  const testDb = `eduatlas_e2e_${process.pid}_${Date.now()}`;
  const adminClient = new Client(getPgClientConfig('postgres'));
  let app: INestApplication;
  let setupSequelize: Sequelize;
  let dbCreated = false;
  const origEnv = {
    DATABASE_URL: process.env.DATABASE_URL,
    DIRECT_URL: process.env.DIRECT_URL,
    DB_NAME: process.env.DB_NAME,
    DB_AUTO_SEED: process.env.DB_AUTO_SEED,
  };

  beforeAll(async () => {
    await adminClient.connect();
    await adminClient.query(`CREATE DATABASE "${testDb}"`);
    dbCreated = true;

    delete process.env.DATABASE_URL;
    delete process.env.DIRECT_URL;
    process.env.DB_NAME = testDb;
    process.env.DB_AUTO_SEED = 'false';

    setupSequelize = getSequelizeInstance(testDb);
    setupSequelize.options.logging = false;
    await setupSequelize.authenticate();
    await applyMigrations(setupSequelize);
    await seedAllDemoData(setupSequelize);
    // Verify idempotency by seeding a second time
    await seedAllDemoData(setupSequelize);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    app.useGlobalInterceptors(new ResponseTransformInterceptor());
    app.useGlobalFilters(new GlobalHttpExceptionFilter());
    await app.init();
  }, 60000);

  afterAll(async () => {
    if (app) await app.close();
    if (setupSequelize) await setupSequelize.close();

    process.env.DATABASE_URL = origEnv.DATABASE_URL;
    process.env.DIRECT_URL = origEnv.DIRECT_URL;
    process.env.DB_NAME = origEnv.DB_NAME;
    process.env.DB_AUTO_SEED = origEnv.DB_AUTO_SEED;

    if (dbCreated && /^eduatlas_e2e_\d+_\d+$/.test(testDb)) {
      await adminClient.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
        [testDb],
      );
      await adminClient.query(`DROP DATABASE IF EXISTS "${testDb}"`);
    }
    await adminClient.end();
  }, 30000);

  function assertSixKeyEnvelope(body: any, expectedSuccess: boolean) {
    expect(body).toEqual(
      expect.objectContaining({
        success: expectedSuccess,
        message: expect.any(String),
        requestId: expect.any(String),
      }),
    );
    expect(Object.keys(body).sort()).toEqual([
      'data',
      'error',
      'message',
      'meta',
      'requestId',
      'success',
    ]);
    if (expectedSuccess) {
      expect(body.error).toBeNull();
    } else {
      expect(body.data).toBeNull();
      expect(body.meta).toBeNull();
      expect(body.error).toEqual(expect.objectContaining({ code: expect.any(String) }));
    }
  }

  it('serves public observability endpoints (/health, /version, /public) with 6-key envelope and X-Request-Id', async () => {
    for (const path of ['/api/v1/health', '/api/v1/version', '/api/v1/public']) {
      const res = await request(app.getHttpServer())
        .get(path)
        .set('X-Request-Id', 'req-e2e-obs')
        .expect(200);
      assertSixKeyEnvelope(res.body, true);
      expect(res.headers['x-request-id']).toBe('req-e2e-obs');
      expect(res.body.requestId).toBe('req-e2e-obs');
    }
  });

  it('keeps public education analytics endpoints accessible without auth and includes full pagination meta', async () => {
    const overview = await request(app.getHttpServer()).get('/api/v1/education/overview').expect(200);
    assertSixKeyEnvelope(overview.body, true);
    expect(overview.body.data).toBeTruthy();

    const schools = await request(app.getHttpServer())
      .get('/api/v1/education/schools?page=1&limit=5')
      .expect(200);
    assertSixKeyEnvelope(schools.body, true);
    expect(Array.isArray(schools.body.data)).toBe(true);
    expect(schools.body.meta?.pagination).toEqual(
      expect.objectContaining({
        page: 1,
        limit: 5,
        total: expect.any(Number),
        totalPages: expect.any(Number),
        hasNextPage: expect.any(Boolean),
        hasPrevPage: false,
      }),
    );

    const disparity = await request(app.getHttpServer())
      .get('/api/v1/education/analytics/disparity-3t')
      .expect(200);
    assertSixKeyEnvelope(disparity.body, true);
    expect(disparity.body.data.summary.totalRegencies).toBeGreaterThan(0);
  });

  it('authenticates all 5 mandatory default users with password 123', async () => {
    for (const user of DEFAULT_SEED_USERS) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: DEFAULT_SEED_PASSWORD })
        .expect(200);
      assertSixKeyEnvelope(res.body, true);
      expect(res.body.data.user.email).toBe(user.email);
      expect(res.body.data.user.role).toBe(user.role);
      expect(res.body.data.tokens.accessToken).toBeTruthy();
      expect(res.body.data.tokens.refreshToken).toBeTruthy();
    }
  });

  it('enforces ADMIN-only RBAC on /monitoring and /activities and supports token refresh/me/logout', async () => {
    // 401 without token
    const unauth = await request(app.getHttpServer()).get('/api/v1/monitoring').expect(401);
    assertSixKeyEnvelope(unauth.body, false);
    expect(unauth.body.error.code).toBe('UNAUTHORIZED');

    // Login as MEMBER (dino@mail.com) -> 403 on monitoring & activities
    const memberLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'dino@mail.com', password: DEFAULT_SEED_PASSWORD })
      .expect(200);
    const memberToken = memberLogin.body.data.tokens.accessToken;

    const forbiddenMonitoring = await request(app.getHttpServer())
      .get('/api/v1/monitoring')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);
    assertSixKeyEnvelope(forbiddenMonitoring.body, false);
    expect(forbiddenMonitoring.body.error.code).toBe('FORBIDDEN');

    const forbiddenActivities = await request(app.getHttpServer())
      .get('/api/v1/activities')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);
    assertSixKeyEnvelope(forbiddenActivities.body, false);

    // Login as ADMIN (tests@mail.com) -> 200 on /me, /monitoring, /activities, /refresh, /logout
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'tests@mail.com', password: DEFAULT_SEED_PASSWORD })
      .expect(200);
    const adminToken = adminLogin.body.data.tokens.accessToken;
    const adminRefresh = adminLogin.body.data.tokens.refreshToken;

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assertSixKeyEnvelope(meRes.body, true);
    expect(meRes.body.data.email).toBe('tests@mail.com');
    expect(meRes.body.data.role).toBe('ADMIN');

    const monitoringRes = await request(app.getHttpServer())
      .get('/api/v1/monitoring')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assertSixKeyEnvelope(monitoringRes.body, true);
    expect(monitoringRes.body.data.database.status).toBe('up');
    expect(monitoringRes.body.data.database.counts.users).toBe(5);

    const activitiesRes = await request(app.getHttpServer())
      .get('/api/v1/activities?page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assertSixKeyEnvelope(activitiesRes.body, true);
    expect(Array.isArray(activitiesRes.body.data)).toBe(true);
    expect(activitiesRes.body.meta.pagination).toEqual(
      expect.objectContaining({
        page: 1,
        limit: 5,
        hasPrevPage: false,
      }),
    );

    const refreshed = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: adminRefresh })
      .expect(200);
    assertSixKeyEnvelope(refreshed.body, true);
    expect(refreshed.body.data.tokens.accessToken).toBeTruthy();

    const logoutRes = await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${refreshed.body.data.tokens.accessToken}`)
      .expect(200);
    assertSixKeyEnvelope(logoutRes.body, true);
    expect(logoutRes.body.data).toBeNull();
  });

  it('returns 6-key error envelope for validation errors and unknown routes', async () => {
    const badLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '' })
      .expect(400);
    assertSixKeyEnvelope(badLogin.body, false);
    expect(badLogin.body.error.code).toBe('VALIDATION_ERROR');

    const notFound = await request(app.getHttpServer())
      .get('/api/v1/does-not-exist')
      .expect(404);
    assertSixKeyEnvelope(notFound.body, false);
    expect(notFound.body.error.code).toBe('NOT_FOUND');
  });

  it('generates complete OpenAPI 3.0 request and 6-key response schemas for every endpoint', () => {
    const config = new DocumentBuilder()
      .setTitle('EduAtlas API')
      .setVersion('1.2.0')
      .addBearerAuth()
      .build();
    const doc = enrichOpenApiDocument(SwaggerModule.createDocument(app, config));

    expect(Object.keys(doc.paths).length).toBeGreaterThanOrEqual(30);
    expect(Object.keys(doc.components?.schemas || {}).length).toBeGreaterThanOrEqual(20);

    const bodyOptional = new Set(['POST /api/v1/auth/logout']);
    for (const [routePath, pathItem] of Object.entries(doc.paths)) {
      for (const [method, op] of Object.entries(pathItem as Record<string, any>)) {
        if (!op || typeof op !== 'object' || !op.responses) continue;
        const key = `${method.toUpperCase()} ${routePath}`;
        const successResp = op.responses['200'] || op.responses['201'];
        expect(successResp?.content?.['application/json']?.schema).toBeDefined();
        if (['post', 'put', 'patch'].includes(method) && !bodyOptional.has(key)) {
          expect(op.requestBody?.content?.['application/json']?.schema).toBeDefined();
        }
      }
    }
  });
});
