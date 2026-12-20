import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUser } from './authenticated-user.js';

/**
 * TEMPORAIRE (avant Keycloak) : l'utilisateur est lu dans les en-têtes
 *   x-user-id   (défaut : client-test)
 *   x-user-role (défaut : CLIENT ; mettre ADMIN pour tester l'admin)
 * À l'étape Keycloak, ce guard sera remplacé par la validation du JWT.
 */
@Injectable()
export class DevAuthGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<{
      headers: Record<string, string | string[] | undefined>;
      user?: AuthenticatedUser;
    }>();
    const header = (name: string) => {
      const v = req.headers[name];
      return Array.isArray(v) ? v[0] : v;
    };
    req.user = {
      sub: header('x-user-id') ?? 'client-test',
      roles: [(header('x-user-role') ?? 'CLIENT').toUpperCase()],
    };
    return true;
  }
}
