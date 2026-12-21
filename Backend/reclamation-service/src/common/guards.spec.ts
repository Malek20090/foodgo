import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';
import { ROLES_KEY } from './roles.decorator.js';
import { verifyToken } from './jwt.js';

// On ne contacte pas Keycloak : verifyToken est remplacé par une fausse version
vi.mock('./jwt.js', () => ({ verifyToken: vi.fn() }));

/** Faux contexte HTTP Nest : une requête avec des en-têtes, et des métadonnées sur la route */
function context(headers: Record<string, string>, metadata: Record<string, unknown> = {}, user?: unknown) {
  const req: { headers: Record<string, string>; user?: unknown } = { headers, user };
  const handler = () => undefined;
  for (const [key, value] of Object.entries(metadata)) Reflect.defineMetadata(key, value, handler);
  const ctx = {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => handler,
    getClass: () => class {},
  } as unknown as ExecutionContext;
  return { ctx, req };
}

describe('JwtAuthGuard (token Keycloak)', () => {
  const guard = new JwtAuthGuard(new Reflector());

  it('laisse passer une route @Public() sans token (ex. /ping)', async () => {
    const { ctx } = context({}, { [IS_PUBLIC_KEY]: true });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });

  it('pas de token -> 401', async () => {
    const { ctx } = context({});
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('token faux ou expiré -> 401', async () => {
    vi.mocked(verifyToken).mockRejectedValue(new Error('signature invalide'));
    const { ctx } = context({ authorization: 'Bearer faux' });
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it("token valide -> l'utilisateur (sub + rôles) est mis dans la requête", async () => {
    const user = { sub: 'client-1', roles: ['CLIENT'], token: 'bon' };
    vi.mocked(verifyToken).mockResolvedValue(user);
    const { ctx, req } = context({ authorization: 'Bearer bon' });

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(verifyToken).toHaveBeenCalledWith('bon');
    expect(req.user).toEqual(user);
  });
});

describe('RolesGuard (@Roles)', () => {
  const guard = new RolesGuard(new Reflector());

  it('route sans @Roles -> accès autorisé', () => {
    const { ctx } = context({}, {}, { sub: 'x', roles: [] });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('@Roles("ADMIN") avec un ADMIN -> autorisé', () => {
    const { ctx } = context({}, { [ROLES_KEY]: ['ADMIN'] }, { sub: 'a', roles: ['ADMIN'] });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('@Roles("ADMIN") avec un CLIENT -> 403', () => {
    const { ctx } = context({}, { [ROLES_KEY]: ['ADMIN'] }, { sub: 'c', roles: ['CLIENT'] });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('@Roles("CLIENT", "ADMIN") accepte l’un ou l’autre', () => {
    const { ctx } = context({}, { [ROLES_KEY]: ['CLIENT', 'ADMIN'] }, { sub: 'c', roles: ['CLIENT'] });
    expect(guard.canActivate(ctx)).toBe(true);
  });
});
