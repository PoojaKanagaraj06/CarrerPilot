import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import app from './app.js';
import { seedDevelopmentIfEmpty } from './seeds/seedDev.js';
import { ensureJobSourcesAndSync } from './services/jobAdapters.js';

const JOB_SYNC_INTERVAL_MS = 30 * 60 * 1000;

async function startServer() {
  try {
    await connectDB();

    if (env.nodeEnv === 'development' && !env.mongoUri) {
      await seedDevelopmentIfEmpty();
    }

    const server = app.listen(env.port, () => {
      console.info(`[server] CareerPilot API listening on http://localhost:${env.port}`);
    });

    const syncJobs = () => {
      ensureJobSourcesAndSync()
        .then(({ inserted, updated }) => {
          console.info(`[jobs] Feed sync complete: ${inserted} new, ${updated} refreshed.`);
        })
        .catch((err) => {
          console.error('[jobs] Feed sync failed:', err);
        });
    };
    const jobSyncInterval = setInterval(syncJobs, JOB_SYNC_INTERVAL_MS);
    jobSyncInterval.unref();
    syncJobs();

    const shutdown = async () => {
      console.info('[server] Shutting down gracefully...');
      clearInterval(jobSyncInterval);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  }
}

startServer();
