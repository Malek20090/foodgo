import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Endpoint accessible sans token, ex. le /ping */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
