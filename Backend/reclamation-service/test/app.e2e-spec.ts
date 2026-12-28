import { Test } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ReclamationController } from '../src/reclamation/reclamation.controller.js';
import { ReclamationService } from '../src/reclamation/reclamation.service.js';
import { JwtAuthGuard } from '../src/common/jwt-auth.guard.js';
import { RolesGuard } from '../src/common/roles.guard.js';
import { verifyToken } from '../src/common/jwt.js';

/**
 * Test e2e de l'API HTTP (vraies routes, vrais guards, vraie validation des DTO).
 * Sans MySQL ni Keycloak : le service est simulé et les tokens de test sont reconnus par une fausse verifyToken.
 */
vi.mock('../src/common/jwt.js', () => ({ verifyToken: vi.fn() }));

const USERS: Record<string, { sub: string; roles: string[] }> = {
  'token-client': { sub: 'client-1', roles: ['CLIENT'] },
  'token-admin': { sub: 'admin-1', roles: ['ADMIN'] },
};

const RECLAMATION = { id: 1, orderId: 42, type: 'Plat manquant', status: 'OUVERTE', createdAt: '2026-12-20T10:00:00.000Z', messages: [] };

describe('API /api/reclamations (e2e)', () => {
  let app: INestApplication<App>;
  const service = {
    findMine: vi.fn().mockResolvedValue([RECLAMATION]),
    findAll: vi.fn().mockResolvedValue([RECLAMATION]),
    findOne: vi.fn().mockResolvedValue(RECLAMATION),
    create: vi.fn().mockResolvedValue(RECLAMATION),
    updateStatus: vi.fn().mockResolvedValue({ ...RECLAMATION, status: 'EN_COURS' }),
    addMessage: vi.fn().mockResolvedValue({ from: 'CLIENT', text: 'Bonjour', at: '2026-12-20T11:00:00.000Z' }),
    updateMessage: vi.fn().mockResolvedValue({ id: 7, from: 'CLIENT', text: 'Bonsoir', edited: true }),
    deleteMessage: vi.fn().mockResolvedValue(undefined),
  };

  beforeAll(async () => {
    vi.mocked(verifyToken).mockImplementation(async (token: string) => {
      const user = USERS[token];
      if (!user) throw new Error('token invalide');
      return { ...user, token };
    });

    const moduleRef = await Test.createTestingModule({
      controllers: [ReclamationController],
      providers: [{ provide: ReclamationService, useValue: service }, JwtAuthGuard, RolesGuard],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true })); // comme dans main.ts
    app.setGlobalPrefix('api/reclamations');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  it('GET /ping est public -> 200 "pong"', () =>
    request(app.getHttpServer()).get('/api/reclamations/ping').expect(200).expect('pong'));

  it('sans token -> 401', () => request(app.getHttpServer()).get('/api/reclamations/me').expect(401));

  it('token invalide -> 401', () =>
    request(app.getHttpServer()).get('/api/reclamations/me').set(as('n-importe-quoi')).expect(401));

  it('CLIENT : GET /me -> 200', async () => {
    const res = await request(app.getHttpServer()).get('/api/reclamations/me').set(as('token-client')).expect(200);
    expect(res.body).toEqual([RECLAMATION]);
    expect(service.findMine).toHaveBeenCalledWith(expect.objectContaining({ sub: 'client-1' }));
  });

  it('CLIENT : GET / (liste admin) -> 403', () =>
    request(app.getHttpServer()).get('/api/reclamations').set(as('token-client')).expect(403));

  it('ADMIN : GET /?status=OUVERTE -> 200', async () => {
    await request(app.getHttpServer()).get('/api/reclamations?status=OUVERTE').set(as('token-admin')).expect(200);
    expect(service.findAll).toHaveBeenCalledWith('OUVERTE');
  });

  it('ADMIN : statut de filtre inconnu -> 400', () =>
    request(app.getHttpServer()).get('/api/reclamations?status=FINIE').set(as('token-admin')).expect(400));

  it('CLIENT : POST / avec un body valide -> 201', () =>
    request(app.getHttpServer())
      .post('/api/reclamations')
      .set(as('token-client'))
      .send({ orderId: 42, type: 'Plat manquant' })
      .expect(201));

  it('CLIENT : POST / avec un body invalide -> 400', () =>
    request(app.getHttpServer())
      .post('/api/reclamations')
      .set(as('token-client'))
      .send({ orderId: 'abc', type: '' })
      .expect(400));

  it('ADMIN : POST / (réservé aux clients) -> 403', () =>
    request(app.getHttpServer())
      .post('/api/reclamations')
      .set(as('token-admin'))
      .send({ orderId: 42, type: 'Plat manquant' })
      .expect(403));

  it('CLIENT : PATCH /1/status (réservé à l’admin) -> 403', () =>
    request(app.getHttpServer())
      .patch('/api/reclamations/1/status')
      .set(as('token-client'))
      .send({ status: 'EN_COURS' })
      .expect(403));

  it('ADMIN : PATCH /1/status -> 200', () =>
    request(app.getHttpServer())
      .patch('/api/reclamations/1/status')
      .set(as('token-admin'))
      .send({ status: 'EN_COURS' })
      .expect(200));

  it('ADMIN : PATCH avec un statut inconnu -> 400', () =>
    request(app.getHttpServer())
      .patch('/api/reclamations/1/status')
      .set(as('token-admin'))
      .send({ status: 'FINIE' })
      .expect(400));

  it('CLIENT : POST /1/messages -> 201', () =>
    request(app.getHttpServer())
      .post('/api/reclamations/1/messages')
      .set(as('token-client'))
      .send({ text: 'Bonjour' })
      .expect(201));

  it('CLIENT : PATCH /1/messages/7 -> 200, texte vide -> 400', async () => {
    const patch = (text: string) =>
      request(app.getHttpServer()).patch('/api/reclamations/1/messages/7').set(as('token-client')).send({ text });
    await patch('Bonsoir').expect(200);
    expect(service.updateMessage).toHaveBeenCalledWith(1, 7, 'Bonsoir', expect.objectContaining({ sub: 'client-1' }));
    await patch('').expect(400);
  });

  it('DELETE /1/messages/7 -> 204, sans token -> 401', async () => {
    await request(app.getHttpServer()).delete('/api/reclamations/1/messages/7').set(as('token-client')).expect(204);
    await request(app.getHttpServer()).delete('/api/reclamations/1/messages/7').expect(401);
  });

  it('id non numérique -> 400', () =>
    request(app.getHttpServer()).get('/api/reclamations/abc').set(as('token-client')).expect(400));
});
