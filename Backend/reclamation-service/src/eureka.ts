import eureka from 'eureka-js-client';

const { Eureka } = eureka;

// Inscrit reclamation-service dans l'annuaire Eureka (port 8761)
export function registerWithEureka(port: number) {
  const host = process.env.EUREKA_HOST ?? 'localhost';
  const myHost = process.env.SERVICE_HOST ?? 'localhost';

  const client = new Eureka({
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
    eureka: { host, port: 8761, servicePath: '/eureka/apps/' },
  });

  client.start((error: unknown) => {
    if (error) console.error('Eureka : inscription impossible', error);
    else console.log('Eureka : reclamation-service inscrit ✅');
  });

  // À l'arrêt (Ctrl + C), on se désinscrit proprement
  process.on('SIGINT', () => client.stop(() => process.exit(0)));
}