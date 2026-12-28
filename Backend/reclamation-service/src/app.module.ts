import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReclamationModule } from './reclamation/reclamation.module.js';
import { getNumber, getString } from './config/settings.js';

@Module({
  imports: [
    ReclamationModule,
    // Connexion à MySQL (XAMPP). Les valeurs viennent du Config Server
    // (config-repo/reclamation-service.yml, section reclamation.datasource).
    // forRootAsync : lu au démarrage, APRÈS le chargement de la config (main.ts).
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'mysql',
        host: getString('reclamation.datasource.host', 'localhost'),
        port: getNumber('reclamation.datasource.port', 3306),
        username: getString('reclamation.datasource.username', 'root'),
        password: getString('reclamation.datasource.password', ''),
        database: getString('reclamation.datasource.database', 'foodgo_reclamation'),
        autoLoadEntities: true, // charge les entités toutes seules
        synchronize: true, // crée les tables automatiquement (en dev seulement)
      }),
    }),
  ],
  // Le "ping" est maintenant dans ReclamationController
})
export class AppModule {}