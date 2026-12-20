import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/** Rôles autorisés sur un endpoint, ex. @Roles('ADMIN') */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
