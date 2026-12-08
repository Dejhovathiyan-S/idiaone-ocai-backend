import mongoose from 'mongoose';
import { env } from './env';

let connectionPromise: Promise<typeof mongoose> | null = null;

export const connectDatabase = async (uri: string = env.mongodbUri): Promise<typeof mongoose> => {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }
  if (!connectionPromise) {
    mongoose.set('strictQuery', true);
    connectionPromise = mongoose.connect(uri).catch((err) => {
      connectionPromise = null;
      throw err;
    });
  }
  return connectionPromise;
};

export const disconnectDatabase = async (): Promise<void> => {
  connectionPromise = null;
  await mongoose.disconnect();
};
