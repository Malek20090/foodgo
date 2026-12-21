import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUser } from './authenticated-user.js';

/** Injecte l'utilisateur connecté dans une méthode du controller : @CurrentUser() user */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
  return req.user as AuthenticatedUser;
});
