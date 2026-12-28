import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ReclamationService } from './reclamation.service.js';
import { MessageSender, ReclamationStatus } from './entities/enums.js';
import type { Reclamation } from './entities/reclamation.entity.js';
import type { AuthenticatedUser } from '../common/authenticated-user.js';

// Utilisateurs de test (comme dans Keycloak : sub + rôles)
const client1: AuthenticatedUser = { sub: 'client-1', roles: ['CLIENT'], token: 't1' };
const client2: AuthenticatedUser = { sub: 'client-2', roles: ['CLIENT'], token: 't2' };
const admin: AuthenticatedUser = { sub: 'admin-1', roles: ['ADMIN'], token: 'ta' };

function reclamation(overrides: Partial<Reclamation> = {}): Reclamation {
  return {
    id: 1,
    orderId: 42,
    clientId: client1.sub,
    type: 'Plat manquant',
    status: ReclamationStatus.OUVERTE,
    createdAt: new Date('2026-12-20T10:00:00Z'),
    updatedAt: new Date('2026-12-20T10:00:00Z'),
    messages: [],
    ...overrides,
  } as Reclamation;
}

/** Crée le service avec de faux dépôts (pas de MySQL), un faux order-service, RabbitMQ et chat. */
function setup() {
  const reclamations = {
    findOne: vi.fn(),
    find: vi.fn(),
    create: vi.fn((data: Partial<Reclamation>) => data),
    save: vi.fn(async (r: Reclamation) => Object.assign(reclamation(), r)),
  };
  const messages = {
    create: vi.fn((data: object) => data),
    update: vi.fn(),
    delete: vi.fn(),
    save: vi.fn(async (m: object) => ({ ...m, id: 7, at: new Date('2026-12-20T11:00:00Z') })),
  };
  const orders = { assertOrderBelongsTo: vi.fn().mockResolvedValue({ id: 42, clientId: client1.sub, status: 'DELIVERED' }) };
  const events = { publish: vi.fn().mockResolvedValue(undefined) };
  const chat = { message: vi.fn(), messageUpdated: vi.fn(), messageDeleted: vi.fn(), status: vi.fn() };

  const service = new ReclamationService(
    reclamations as never,
    messages as never,
    orders as never,
    events as never,
    chat as never,
  );
  return { service, reclamations, messages, orders, events, chat };
}

describe('ReclamationService', () => {
  describe('create', () => {
    it('crée la réclamation (OUVERTE par défaut) et publie reclamation.created', async () => {
      const { service, reclamations, orders, events } = setup();
      reclamations.findOne.mockResolvedValue(null); // aucune réclamation déjà ouverte

      const res = await service.create({ orderId: 42, type: 'Plat manquant' }, client1);

      expect(orders.assertOrderBelongsTo).toHaveBeenCalledWith(42, client1);
      expect(res).toMatchObject({ id: 1, orderId: 42, type: 'Plat manquant', status: 'OUVERTE', messages: [] });
      expect(events.publish).toHaveBeenCalledWith('reclamation.created', expect.objectContaining({ orderId: 42 }));
    });

    it('refuse une 2e réclamation ouverte sur la même commande (409)', async () => {
      const { service, reclamations, events } = setup();
      reclamations.findOne.mockResolvedValue(reclamation());

      await expect(service.create({ orderId: 42, type: 'Retard' }, client1)).rejects.toThrow(ConflictException);
      expect(events.publish).not.toHaveBeenCalled();
    });

    it("refuse si order-service dit que la commande n'est pas au client (403)", async () => {
      const { service, orders, reclamations } = setup();
      orders.assertOrderBelongsTo.mockRejectedValue(new ForbiddenException("La commande 42 n'est pas la vôtre"));

      await expect(service.create({ orderId: 42, type: 'Retard' }, client2)).rejects.toThrow(ForbiddenException);
      expect(reclamations.save).not.toHaveBeenCalled();
    });

    it('refuse une commande inexistante (404)', async () => {
      const { service, orders } = setup();
      orders.assertOrderBelongsTo.mockRejectedValue(new NotFoundException('Commande 999 introuvable'));

      await expect(service.create({ orderId: 999, type: 'Retard' }, client1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findOne', () => {
    it('le propriétaire voit sa réclamation', async () => {
      const { service, reclamations } = setup();
      reclamations.findOne.mockResolvedValue(reclamation());
      await expect(service.findOne(1, client1)).resolves.toMatchObject({ id: 1 });
    });

    it("un autre client ne peut pas la voir (403)", async () => {
      const { service, reclamations } = setup();
      reclamations.findOne.mockResolvedValue(reclamation());
      await expect(service.findOne(1, client2)).rejects.toThrow(ForbiddenException);
    });

    it("l'ADMIN voit toutes les réclamations", async () => {
      const { service, reclamations } = setup();
      reclamations.findOne.mockResolvedValue(reclamation());
      await expect(service.findOne(1, admin)).resolves.toMatchObject({ id: 1 });
    });

    it('réclamation inconnue (404)', async () => {
      const { service, reclamations } = setup();
      reclamations.findOne.mockResolvedValue(null);
      await expect(service.findOne(999, admin)).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateStatus (workflow OUVERTE -> EN_COURS -> RESOLUE / REJETEE)', () => {
    it.each([
      [ReclamationStatus.OUVERTE, ReclamationStatus.EN_COURS],
      [ReclamationStatus.OUVERTE, ReclamationStatus.REJETEE],
      [ReclamationStatus.EN_COURS, ReclamationStatus.RESOLUE],
      [ReclamationStatus.EN_COURS, ReclamationStatus.REJETEE],
    ])('autorise %s -> %s, publie l’événement et prévient le chat', async (from, to) => {
      const { service, reclamations, events, chat } = setup();
      reclamations.findOne.mockResolvedValue(reclamation({ status: from }));

      const res = await service.updateStatus(1, to);

      expect(res.status).toBe(to);
      expect(events.publish).toHaveBeenCalledWith('reclamation.status.changed', expect.objectContaining({ status: to }), from);
      expect(chat.status).toHaveBeenCalledWith(1, to);
    });

    it.each([
      [ReclamationStatus.OUVERTE, ReclamationStatus.RESOLUE],
      [ReclamationStatus.RESOLUE, ReclamationStatus.EN_COURS],
      [ReclamationStatus.REJETEE, ReclamationStatus.OUVERTE],
    ])('interdit %s -> %s (409)', async (from, to) => {
      const { service, reclamations, events } = setup();
      reclamations.findOne.mockResolvedValue(reclamation({ status: from }));

      await expect(service.updateStatus(1, to)).rejects.toThrow(ConflictException);
      expect(events.publish).not.toHaveBeenCalled();
    });

    it('réclamation inconnue (404)', async () => {
      const { service, reclamations } = setup();
      reclamations.findOne.mockResolvedValue(null);
      await expect(service.updateStatus(999, ReclamationStatus.EN_COURS)).rejects.toThrow(NotFoundException);
    });
  });

  describe('addMessage (chat)', () => {
    it('un message du client est marqué CLIENT et poussé en temps réel', async () => {
      const { service, reclamations, messages, chat } = setup();
      reclamations.findOne.mockResolvedValue(reclamation());

      const msg = await service.addMessage(1, 'Il manque mon dessert', client1);

      expect(msg).toEqual({
        id: 7, from: MessageSender.CLIENT, text: 'Il manque mon dessert', at: '2026-12-20T11:00:00.000Z', edited: false,
      });
      expect(messages.create).toHaveBeenCalledWith(expect.objectContaining({ senderId: client1.sub }));
      expect(chat.message).toHaveBeenCalledWith({ reclamationId: 1, ...msg });
    });

    it("un message de l'ADMIN est marqué SUPPORT", async () => {
      const { service, reclamations } = setup();
      reclamations.findOne.mockResolvedValue(reclamation({ status: ReclamationStatus.EN_COURS }));
      await expect(service.addMessage(1, 'On vous rembourse', admin)).resolves.toMatchObject({ from: MessageSender.SUPPORT });
    });

    it('chat en lecture seule quand la réclamation est clôturée (409)', async () => {
      const { service, reclamations, messages } = setup();
      reclamations.findOne.mockResolvedValue(reclamation({ status: ReclamationStatus.RESOLUE }));

      await expect(service.addMessage(1, 'Encore là ?', client1)).rejects.toThrow(ConflictException);
      expect(messages.save).not.toHaveBeenCalled();
    });

    it("un autre client ne peut pas écrire (403)", async () => {
      const { service, reclamations } = setup();
      reclamations.findOne.mockResolvedValue(reclamation());
      await expect(service.addMessage(1, 'Coucou', client2)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('modifier / supprimer un message', () => {
    /** Réclamation de client1 : message 7 écrit par lui, message 8 écrit par le support */
    const withMessages = (status = ReclamationStatus.EN_COURS) =>
      reclamation({
        status,
        messages: [
          { id: 7, senderId: client1.sub, from: MessageSender.CLIENT, text: 'Fote', edited: false, at: new Date('2026-12-20T11:00:00Z') },
          { id: 8, senderId: admin.sub, from: MessageSender.SUPPORT, text: 'Bonjour', edited: false, at: new Date('2026-12-20T11:05:00Z') },
        ] as never,
      });

    it("l'auteur modifie son message : marqué modifié et poussé en temps réel", async () => {
      const { service, reclamations, messages, chat } = setup();
      reclamations.findOne.mockResolvedValue(withMessages());

      const msg = await service.updateMessage(1, 7, 'Faute', client1);

      expect(msg).toEqual({ id: 7, from: 'CLIENT', text: 'Faute', at: '2026-12-20T11:00:00.000Z', edited: true });
      expect(messages.update).toHaveBeenCalledWith(7, { text: 'Faute', edited: true });
      expect(chat.messageUpdated).toHaveBeenCalledWith({ reclamationId: 1, ...msg });
    });

    it("l'auteur supprime son message", async () => {
      const { service, reclamations, messages, chat } = setup();
      reclamations.findOne.mockResolvedValue(withMessages());

      await service.deleteMessage(1, 7, client1);

      expect(messages.delete).toHaveBeenCalledWith(7);
      expect(chat.messageDeleted).toHaveBeenCalledWith(1, 7);
    });

    it.each([
      ["le message de quelqu'un d'autre (403)", 8, client1, ReclamationStatus.EN_COURS, ForbiddenException],
      ["même pour l'ADMIN (403)", 7, admin, ReclamationStatus.EN_COURS, ForbiddenException],
      ['la réclamation d’un autre client (403)', 7, client2, ReclamationStatus.EN_COURS, ForbiddenException],
      ['un message inconnu (404)', 99, client1, ReclamationStatus.EN_COURS, NotFoundException],
      ['un chat clôturé (409)', 7, client1, ReclamationStatus.RESOLUE, ConflictException],
    ])('refuse : %s', async (_cas, messageId, user, status, erreur) => {
      const { service, reclamations, messages } = setup();
      reclamations.findOne.mockResolvedValue(withMessages(status));

      await expect(service.updateMessage(1, messageId, 'x', user)).rejects.toThrow(erreur);
      await expect(service.deleteMessage(1, messageId, user)).rejects.toThrow(erreur);
      expect(messages.update).not.toHaveBeenCalled();
      expect(messages.delete).not.toHaveBeenCalled();
    });
  });

  it('findMine ne cherche que les réclamations du client connecté, messages triés par date', async () => {
    const { service, reclamations } = setup();
    reclamations.find.mockResolvedValue([
      reclamation({
        messages: [
          { from: MessageSender.SUPPORT, text: 'B', at: new Date('2026-12-20T12:00:00Z') },
          { from: MessageSender.CLIENT, text: 'A', at: new Date('2026-12-20T11:00:00Z') },
        ] as never,
      }),
    ]);

    const list = await service.findMine(client1);

    expect(reclamations.find).toHaveBeenCalledWith(expect.objectContaining({ where: { clientId: client1.sub } }));
    expect(list[0].messages.map((m) => m.text)).toEqual(['A', 'B']);
  });
});
