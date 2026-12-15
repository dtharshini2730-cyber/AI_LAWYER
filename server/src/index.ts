import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';
import { seedInitialData } from './services/seedService';

async function bootstrap() {
  await connectDatabase();
  await seedInitialData();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[Server] VERITAX AI API listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Bootstrap] Fatal startup error:', err);
  process.exit(1);
});
