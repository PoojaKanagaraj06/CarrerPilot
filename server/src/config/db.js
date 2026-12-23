import mongoose from 'mongoose';
import env from './env.js';

let memoryServer = null;
let connectionPromise = null;

export function connectDB(uriOverride = null) {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve(mongoose.connection);
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = (async () => {
    let targetUri = uriOverride || env.mongoUri;

    if (!targetUri) {
      if (!env.allowInMemoryDb) {
        throw new Error('MONGO_URI is required. Set it to a reachable MongoDB connection string.');
      }
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      targetUri = memoryServer.getUri();
      console.info(`[db] Started in-memory MongoDB instance at ${targetUri}`);
    }

    await mongoose.connect(targetUri);
    console.info('[db] MongoDB connected');
    return mongoose.connection;
  })().catch(async (err) => {
    connectionPromise = null;
    if (memoryServer) {
      await memoryServer.stop();
      memoryServer = null;
    }
    throw err;
  });

  return connectionPromise;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  connectionPromise = null;
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
