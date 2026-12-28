import { ForbiddenException, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator.js';
import type { AuthenticatedUser } from './authenticated-user.js';

/** Refuse l'accès (403) si l'utilisateur n'a aucun des rôles demandés par @Roles(...) */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[] | undefined>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required || required.length === 0) return true; // endpoint sans @Roles : ouvert

    const user = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>().user;
    if (user && user.roles.some((r) => required.includes(r))) return true;
    throw new ForbiddenException(`Rôle requis : ${required.join(' ou ')}`);
  }
}
