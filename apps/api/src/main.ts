import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { config, validateProviderConfig } from './config';
import { ApiExceptionFilter } from './http/api-exception.filter';

async function bootstrap() {
  validateProviderConfig();
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: config.frontendOrigin, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new ApiExceptionFilter());
  const swaggerConfig = new DocumentBuilder()
    .setTitle('World Alerts API')
    .setDescription('REST API for the World Alerts demo application. External event polling and retention/retry policy are deferred.')
    .setVersion('0.1')
    .addCookieAuth('world_alerts_session', { type: 'apiKey', in: 'cookie' })
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'openapi.json'
  });
  await app.listen(config.port);
  console.log(`API listening on http://localhost:${config.port}`);
}

bootstrap().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
