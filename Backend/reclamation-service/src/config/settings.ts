/**
 * Configuration centralisée (Spring Cloud Config Server, port 8888).
 *
 * Au démarrage, on demande GET {CONFIG_SERVER_URL}/reclamation-service/default.
 * Le Config Server renvoie notre fichier config-repo/reclamation-service.yml
 * puis le fichier commun config-repo/application.yml (déjà "aplatis" en clés a.b.c).
 *
 * Ordre de priorité pour chaque clé :
 *   1. reclamation-service.yml   2. application.yml   3. valeur par défaut du code
 * Les valeurs ${VAR:défaut} sont remplacées par la variable d'environnement VAR si elle existe.
 * Si le Config Server ne répond pas, le service démarre quand même avec les valeurs par défaut
 * (comme "optional:configserver:" en Spring).
 */

type Value = string | number | boolean;

const values = new Map<string, Value>();
let source = 'valeurs par défaut (Config Server non chargé)';

interface ConfigServerResponse {
  propertySources: { name: string; source: Record<string, Value> }[];
}

/** Remplace ${VAR:défaut} par process.env.VAR, sinon par "défaut" */
function resolvePlaceholders(v: Value): Value {
  if (typeof v !== 'string') return v;
  return v.replace(/\$\{([^}:]+)(?::([^}]*))?\}/g, (_m, name: string, def?: string) => process.env[name] ?? def ?? '');
}

export async function loadConfig(): Promise<void> {
  const base = process.env.CONFIG_SERVER_URL ?? 'http://localhost:8888';
  const url = `${base}/reclamation-service/default`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as ConfigServerResponse;

    // Le 1er fichier de la liste est prioritaire : on remplit dans l'ordre inverse
    for (const ps of [...body.propertySources].reverse()) {
      for (const [key, v] of Object.entries(ps.source)) values.set(key, resolvePlaceholders(v));
    }
    source = `Config Server ${base} (${body.propertySources.map((p) => p.name.split('/').pop()).join(' + ')})`;
  } catch (e) {
    source = `valeurs par défaut (Config Server ${base} injoignable : ${String(e)})`;
  }
  console.log(`Config : ${source}`);
}

/** Lit une valeur texte de la config, ex. getString('reclamation.order-service-url', 'http://...') */
export function getString(key: string, def: string): string {
  const v = values.get(key);
  return v === undefined || v === '' ? def : String(v);
}

/** Lit une valeur numérique de la config, ex. getNumber('server.port', 8088) */
export function getNumber(key: string, def: number): number {
  const n = Number(values.get(key));
  return values.has(key) && !Number.isNaN(n) ? n : def;
}
