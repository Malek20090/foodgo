import { routes } from './app.routes';

describe('routes', () => {
  it('a une page d\'accueil', () => {
    expect(routes.some((r) => r.path === '')).toBe(true);
  });
});
