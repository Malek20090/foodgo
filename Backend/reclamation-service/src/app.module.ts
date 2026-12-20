import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { ReclamationModule } from './reclamation/reclamation.module.js';

@Module({
  imports: [
    ReclamationModule,
    // Connexion à MySQL (XAMPP) : base foodgo_reclamation
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 3306),
      username: process.env.DB_USER ?? 'root',
      password: process.env.DB_PASSWORD ?? '',
      database: process.env.DB_NAME ?? 'foodgo_reclamation',
      autoLoadEntities: true, // charge les entités toutes seules
      synchronize: true, // crée les tables automatiquement (en dev seulement)
    }),
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}