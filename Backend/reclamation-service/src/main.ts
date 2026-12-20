import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { registerWithEureka } from './eureka.js';
import { ValidationPipe } from '@nestjs/common';
import { getNumber, loadConfig } from './config/settings.js';

async function bootstrap() {
  // 1. Charger la configuration depuis le Config Server (avant tout le reste)
  await loadConfig();

  const app = await NestFactory.create(AppModule);

  // Valide automatiquement les DTO (erreur 400 si les données sont mauvaises)
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Toutes les routes commencent par /api/reclamations
  app.setGlobalPrefix('api/reclamations');

  // Swagger : documentation de l'API sur /swagger-ui
  // Bouton "Authorize" : coller un token Keycloak (scripts/get-token.ps1)
  const config = new DocumentBuilder()
    .setTitle('FoodGo - reclamation-service')
    .setDescription(
      'Réclamations des clients et chat avec le support.\n\n' +
        'Sécurité : JWT Keycloak (realm foodgo). Obtenir un token : ' +
        '`./scripts/get-token.ps1 client1` ou `./scripts/get-token.ps1 admin1`, ' +
        'puis bouton **Authorize**.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('swagger-ui', app, document, {
    swaggerOptions: { persistAuthorization: true }, // garde le token après un rafraîchissement
  });

  // Port : server.port dans config-repo/reclamation-service.yml
  const port = getNumber('server.port', 8088);
  await app.listen(port);

  // Inscrit le service dans Eureka
  registerWithEureka(port);

  console.log(`reclamation-service démarré sur http://localhost:${port}/api/reclamations`);
  console.log(`Swagger : http://localhost:${port}/swagger-ui`);
}
await bootstrap();