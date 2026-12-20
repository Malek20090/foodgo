import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { registerWithEureka } from './eureka.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
    // Valide automatiquement les DTO (erreur 400 si les données sont mauvaises)
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  // Toutes les routes commencent par /api/reclamations
  app.setGlobalPrefix('api/reclamations');

  // Swagger : documentation de l'API sur /swagger-ui
  const config = new DocumentBuilder()
    .setTitle('FoodGo - reclamation-service')
    .setDescription('Réclamations des clients et chat avec le support')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('swagger-ui', app, document);

  const port = Number(process.env.PORT ?? 8088);
  await app.listen(port);

  // Inscrit le service dans Eureka
  registerWithEureka(port);

  console.log(`reclamation-service démarré sur http://localhost:${port}/api/reclamations`);
  console.log(`Swagger : http://localhost:${port}/swagger-ui`);
}
await bootstrap();