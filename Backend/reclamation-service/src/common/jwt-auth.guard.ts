import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './public.decorator.js';
import { verifyToken } from './jwt.js';
import type { AuthenticatedUser } from './authenticated-user.js';

/**
 * Vérifie le JWT Keycloak envoyé dans "Authorization: Bearer <token>".
 * - pas de token ou token invalide  -> 401
 * - token valide -> l'utilisateur (sub + rôles) est mis dans request.user
 * Les endpoints marqués @Public() passent sans token.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest<{
      headers: Record<string, string | string[] | undefined>;
      user?: AuthenticatedUser;
    }>();
    const auth = req.headers['authorization'];
    const header = Array.isArray(auth) ? auth[0] : auth;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token manquant : en-tête Authorization: Bearer <token>');
    }

    try {
      req.user = await verifyToken(header.slice('Bearer '.length));
      return true;
    } catch {
      throw new UnauthorizedException('Token invalide ou expiré');
    }
  }
}
