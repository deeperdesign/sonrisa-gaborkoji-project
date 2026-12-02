import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { config, validateProviderConfig } from './config';

async function bootstrap() {
  validateProviderConfig();
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: config.frontendOrigin, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(config.port);
  console.log(`API listening on http://localhost:${config.port}`);
}

bootstrap().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
