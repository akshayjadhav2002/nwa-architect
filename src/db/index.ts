import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema.ts';

declare global {
  var _mysqlPool: mysql.Pool | undefined;
}

export const createPool = (): mysql.Pool => {
  if (!global._mysqlPool) {
    const portRaw = process.env.DB_PORT;
    const port = portRaw ? Number(portRaw) : 3306;

    global._mysqlPool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number.isFinite(port) && port > 0 ? port : 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 15000,
      charset: 'utf8mb4',
    });
  }
  return global._mysqlPool;
};

export const pool = createPool();

export const db = drizzle(pool, { schema, mode: 'default' });
