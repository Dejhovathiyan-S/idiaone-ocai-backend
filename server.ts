import app from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase(env.mongodbUri);
    console.log('[Database] Connected to MongoDB successfully.');

    app.listen(env.port, () => {
      console.log(`[Server] OCAI Awards 2026 API listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('[Startup Error] Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
