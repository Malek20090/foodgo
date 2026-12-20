import { Observable, delay, of } from 'rxjs';

/** Renvoie des données fausses après un petit délai, comme une vraie requête HTTP. */
export function mock<T>(data: T, ms = 350): Observable<T> {
  return of(structuredClone(data)).pipe(delay(ms));
}
