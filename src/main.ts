import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import session from 'express-session';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors({
    origin: ['http://localhost:3000', 'http://localhost:4000', 'https://keycloak.getapp.sh'],
    credentials: true,
  });

  // Global API prefix with exclusions
  app.setGlobalPrefix('api', {
    exclude: ['/callback']
  });

  // Add session middleware for PKCE
  app.use(
    session({
      secret: process.env.SESSION_SECRET || 'workflow-session-secret',
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 600000, // 10 minutes
        sameSite: 'lax',
      },
    }),
  );

  // Global validation pipe
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('GetApp Workflow API')
    .setDescription('Policy-driven workflow management system with Keycloak SSO integration')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Authentication', 'Keycloak SSO and JWT authentication endpoints')
    .addTag('Workflow Management', 'Core workflow operations and n8n integration')
    .addTag('Project Policies', 'Policy-based project workflow management')
    .addTag('Admin', 'Administrative operations')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'GetApp Workflow API Documentation',
    customfavIcon: '/favicon.ico',
    customCss: '.swagger-ui .topbar { display: none }',
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`API Documentation: http://localhost:${port}/docs`);
  console.log(`Keycloak SSO Login: http://localhost:${port}/api/auth/keycloak/login`);
}

bootstrap(); 