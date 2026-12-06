import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildApp } from './app.js';
import { MemoryNavigationRepository } from './infra/repository.js';

const envPaths = [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '../../.env'),
];
for (const p of envPaths) {
  if (existsSync(p)) {
    dotenv.config({ path: p });
    break;
  }
}

let targetPort = Number(process.env.PORT ?? (process.env.API_PORT ?? 3002));
const host = process.env.HOST ?? '0.0.0.0';

const repository = new MemoryNavigationRepository();
const app = await buildApp({
  repository,
  logger: true,
  checkCacheHealth: async () => {},
});

let address = '';
try {
  address = await app.listen({ port: targetPort, host });
} catch (error: any) {
  if (error.code === 'EADDRINUSE' || error.code === 'EACCES') {
    targetPort = targetPort === 3002 ? 3000 : 3002;
    console.log(`Port busy or reserved. Retrying on fallback port ${targetPort}...`);
    address = await app.listen({ port: targetPort, host });
  } else {
    app.log.error(error);
    process.exit(1);
  }
}

console.log(`\n=================================================================`);
console.log(`  LandmarkNav API is running (In-Memory Standalone Mode)`);
console.log(`  Endpoint:  ${address}`);
console.log(`  Health:    ${address}/healthz`);
console.log(`  Readiness: ${address}/readyz`);
console.log(`=================================================================\n`);
