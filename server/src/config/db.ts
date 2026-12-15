import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env';

let memoryServer: MongoMemoryServer | null = null;
let dbMode: 'mongodb' | 'memory' = 'mongodb';

export function getDbMode(): 'mongodb' | 'memory' {
  return dbMode;
}

export async function connectDatabase(): Promise<void> {
  if (env.useInMemoryDb === 'true') {
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri());
    dbMode = 'memory';
    console.log('[DB] Connected to in-memory MongoDB');
    return;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 3000,
    });
    dbMode = 'mongodb';
    console.log(`[DB] Connected to MongoDB at ${env.mongodbUri}`);
  } catch (err) {
    if (env.useInMemoryDb === 'auto' && env.nodeEnv !== 'production') {
      console.warn('[DB] Local MongoDB not reachable; starting mongodb-memory-server for development.');
      memoryServer = await MongoMemoryServer.create();
      await mongoose.connect(memoryServer.getUri());
      dbMode = 'memory';
      console.log('[DB] Connected to in-memory MongoDB');
    } else {
      throw err;
    }
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
