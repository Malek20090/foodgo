import eureka from 'eureka-js-client';
import { getString } from './config/settings.js';

const { Eureka } = eureka;

// Client Eureka partagé : sert à s'inscrire ET à trouver les autres services
let client: InstanceType<typeof Eureka> | undefined;

// Inscrit reclamation-service dans l'annuaire Eureka (port 8761)
export function registerWithEureka(port: number) {
  // Adresse d'Eureka : eureka.client.service-url.defaultZone (config-repo/application.yml)
  const zone = new URL(getString('eureka.client.service-url.defaultZone', 'http://localhost:8761/eureka'));
  const myHost = process.env.SERVICE_HOST ?? 'localhost';

  const c = new Eureka({
    instance: {
      app: 'reclamation-service',
      instanceId: `${myHost}:reclamation-service:${port}`,
      hostName: myHost,
      ipAddr: '127.0.0.1',
      port: { $: port, '@enabled': true },
      vipAddress: 'reclamation-service',
      statusPageUrl: `http://${myHost}:${port}/api/reclamations/ping`,
      healthCheckUrl: `http://${myHost}:${port}/api/reclamations/ping`,
      dataCenterInfo: {
        '@class': 'com.netflix.appinfo.InstanceInfo$DefaultDataCenterInfo',
        name: 'MyOwn',
      },
    },
    eureka: {
      host: zone.hostname,
      port: Number(zone.port || 80),
      servicePath: `${zone.pathname.replace(/\/$/, '')}/apps/`,
    },
  });
  client = c;

  c.start((error: unknown) => {
    if (error) console.error('Eureka : inscription impossible', error);
    else console.log('Eureka : reclamation-service inscrit ✅');
  });

  // À l'arrêt (Ctrl + C), on se désinscrit proprement
  process.on('SIGINT', () => c.stop(() => process.exit(0)));
}

/**
 * Cherche l'adresse d'un service dans Eureka (ex. 'ORDER-SERVICE').
 * Renvoie par ex. "http://DESKTOP-XXX:8082", ou undefined si introuvable.
 */
export function findServiceUrl(appId: string): string | undefined {
  const instances = client?.getInstancesByAppId(appId) ?? [];
  const up = instances.find((i) => i.status === 'UP');
  if (!up) return undefined;
  // Selon la version, le port arrive sous la forme { $: 8082 } ou { port: 8082 }
  const p = up.port as { $?: number; port?: number } | number;
  const port = typeof p === 'number' ? p : (p.$ ?? p.port);
  return `http://${up.hostName}:${port}`;
}
