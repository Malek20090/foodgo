import { ForbiddenException, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { OrderClient } from './order.client.js';
import type { AuthenticatedUser } from '../common/authenticated-user.js';

const client1: AuthenticatedUser = { sub: 'client-1', roles: ['CLIENT'], token: 'jwt-client-1' };

/** Remplace fetch par une fausse réponse d'order-service */
function orderServiceAnswers(status: number, body: unknown = {}) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('OrderClient (appel à order-service)', () => {
  beforeAll(() => Logger.overrideLogger(false)); // pas d'avertissements dans la sortie des tests
  afterAll(() => Logger.overrideLogger(['log', 'error', 'warn']));
  afterEach(() => vi.unstubAllGlobals());

  it('accepte la commande du client et transmet son token', async () => {
    const fetchMock = orderServiceAnswers(200, { id: 42, clientId: 'client-1', status: 'DELIVERED' });

    await expect(new OrderClient().assertOrderBelongsTo(42, client1)).resolves.toMatchObject({ id: 42 });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/orders\/42$/);
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer jwt-client-1');
  });

  it('commande inexistante -> 404', async () => {
    orderServiceAnswers(404);
    await expect(new OrderClient().assertOrderBelongsTo(999, client1)).rejects.toThrow(NotFoundException);
  });

  it("order-service refuse (commande d'un autre client) -> 403", async () => {
    orderServiceAnswers(403);
    await expect(new OrderClient().assertOrderBelongsTo(42, client1)).rejects.toThrow(ForbiddenException);
  });

  it("double vérification : commande renvoyée mais d'un autre client -> 403", async () => {
    orderServiceAnswers(200, { id: 42, clientId: 'client-2', status: 'DELIVERED' });
    await expect(new OrderClient().assertOrderBelongsTo(42, client1)).rejects.toThrow(ForbiddenException);
  });

  it('order-service éteint -> 503', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(new OrderClient().assertOrderBelongsTo(42, client1)).rejects.toThrow(ServiceUnavailableException);
  });

  it('order-service en erreur (500) -> 503', async () => {
    orderServiceAnswers(500);
    await expect(new OrderClient().assertOrderBelongsTo(42, client1)).rejects.toThrow(ServiceUnavailableException);
  });
});
