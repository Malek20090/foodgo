import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Candidature } from './models';
import { mock } from './mock';

/**
 * recrutement-service (port 8089) — Yassmine Gragba.
 * ➜ Quand ton service tourne : passe USE_MOCK à false.
 */
const USE_MOCK = false;

const LIST: Candidature[] = [
  { id: 1, type: 'LIVREUR', fullName: 'Amine B.', phone: '22 000 000', city: 'Ariana', details: 'Scooter', status: 'EN_ATTENTE' },
  { id: 2, type: 'RESTAURANT', fullName: 'Chez Hamadi', phone: '71 000 000', city: 'Ennasr', details: 'Cuisine tunisienne', status: 'EN_ATTENTE' },
];

@Injectable({ providedIn: 'root' })
export class RecrutementApi {
  private readonly http = inject(HttpClient);

  apply(c: Candidature): Observable<Candidature> {
    if (USE_MOCK) LIST.unshift({ ...c, id: Date.now() % 1000, status: 'EN_ATTENTE' });
    return USE_MOCK ? mock({ ...c, status: 'EN_ATTENTE' as const }, 700) : this.http.post<Candidature>('/api/recrutement/candidatures', c);
  }

  /** ADMIN */
  all(): Observable<Candidature[]> {
    return USE_MOCK ? mock(LIST) : this.http.get<Candidature[]>('/api/recrutement/candidatures');
  }

  decide(id: number, status: 'ACCEPTEE' | 'REFUSEE'): Observable<Candidature | undefined> {
    if (USE_MOCK) {
      const c = LIST.find((x) => x.id === id);
      if (c) c.status = status;
      return mock(c);
    }
    return this.http.patch<Candidature>(`/api/recrutement/candidatures/${id}/status`, { status });
  }
}
