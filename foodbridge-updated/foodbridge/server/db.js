import dns from 'node:dns';
import mongoose from 'mongoose';

// Cache the connection across serverless invocations so each request
// does not open a new connection to MongoDB Atlas.
const cache = globalThis.__fbMongo ?? (globalThis.__fbMongo = { conn: null, promise: null });
const OPTS = { serverSelectionTimeoutMS: 8000, family: 4 };

export async function connectDB() {
  if (cache.conn && mongoose.connection.readyState === 1) return cache.conn;
  cache.conn = null;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set. Add it to your .env file.');

  cache.promise ??= mongoose.connect(process.env.MONGODB_URI, OPTS).catch((err) => {
    if (err?.code === 'ECONNREFUSED' && err?.syscall === 'querySrv') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      return mongoose.connect(process.env.MONGODB_URI, OPTS);
    }
    throw err;
  });
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
  return cache.conn;
}
