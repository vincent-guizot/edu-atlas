import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { resolveDatabase } from './resolve-database';
import { ResponseTransformInterceptor } from './common/response.interceptor';
import { GlobalHttpExceptionFilter } from './common/filters/http-exception.filter';
import { enrichOpenApiDocument } from './common/swagger/openapi-enricher';
import { APP_META } from './constants';

async function bootstrap() {
  await resolveDatabase();
  const { AppModule } = await import('./app.module');
  try {
    const { createDatabase } = await import('./database/scripts/create-database');
    await createDatabase();
  } catch (err: any) {
    Logger.warn(`Auto-create database check: ${err.message}`, 'DatabaseBootstrap');
  }

  const logger = new Logger('EduAtlasBootstrap');
  const app = await NestFactory.create(AppModule);

  const port = process.env.PORT || 3530;
  const apiPrefix = process.env.API_PREFIX || '/api/v1';

  // Global prefix
  app.setGlobalPrefix(apiPrefix.replace(/^\//, ''));

  // CORS
  const corsOrigin = process.env.CORS_ORIGIN?.trim();
  app.enableCors({
    origin: corsOrigin ? corsOrigin.split(',').map((o) => o.trim()) : '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Global Pipes, Interceptors & Exception Filter (Standard 6-key response envelope)
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.useGlobalInterceptors(new ResponseTransformInterceptor());
  app.useGlobalFilters(new GlobalHttpExceptionFilter());

  // Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle(APP_META.NAME)
    .setDescription(
      'Education Intelligence and Data Visualization Platform API contracts. Provides curated snapshot data for Indonesian educational institutions (300 schools, 22 provinces, 27 universities), geography, performance indicators, academic calendar, domain cards, analytics mart, JWT auth, and admin observability.',
    )
    .setVersion(APP_META.VERSION)
    .addBearerAuth()
    .addTag('Auth', 'JWT authentication and session lifecycle')
    .addTag('Observability', 'Service version, public metadata, admin monitoring & audit logs')
    .addTag('Health', 'System health checks and database connectivity')
    .addTag('Snapshots', 'Historical education data snapshots & versioning')
    .addTag('Overview', 'National summary KPIs and macro level distributions')
    .addTag('Schools', 'School catalog, filtering, and accreditation metrics')
    .addTag('Universities', 'Higher education institutions and academic programs')
    .addTag('Students', 'Student demographics and enrollment metrics')
    .addTag('Teachers', 'Teacher distribution and student-to-teacher ratio (STR)')
    .addTag('Geography', 'Regional map coordinates, islands, and province performance')
    .addTag('Analytics', 'Multi-year enrollment, graduation, disparity 3T, budget, forecasting & policy briefs')
    .addTag('Calendar', 'Academic calendar milestones, exams, and national events')
    .addTag('Cards', 'Aggregated domain cards for data sources, imports, and partnerships')
    .addTag('Page Cards', 'Individual card summaries and filters per dashboard page')
    .addTag('Reports', 'Analytical summary narratives and exportable datasets')
    .build();

  const document = enrichOpenApiDocument(SwaggerModule.createDocument(app, config));
  SwaggerModule.setup('api/docs', app, document);
  app.getHttpAdapter().get('/api/docs.json', (_req: any, res: any) => res.json(document));

  await app.listen(port);
  logger.log(`EduAtlas API running on: http://localhost:${port}/${apiPrefix.replace(/^\//, '')}`);
  logger.log(`Swagger documentation available at: http://localhost:${port}/api/docs`);
}

bootstrap();
