import mongoose from 'mongoose';
import env from './env.js';

let memoryServer = null;

export async function connectDB(uriOverride = null) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let targetUri = uriOverride || env.mongoUri;

  if (!targetUri) {
    if (!env.allowInMemoryDb && env.nodeEnv === 'production') {
      throw new Error('MONGO_URI is required when ALLOW_IN_MEMORY_DB is disabled.');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    targetUri = memoryServer.getUri();
    console.info(`[db] Started in-memory MongoDB instance at ${targetUri}`);
  }

  await mongoose.connect(targetUri);
  console.info('[db] MongoDB connected');
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
