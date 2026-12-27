import { defineConfig } from 'drizzle-kit';

const dbHost = process.env.DB_HOST;
const dbPortRaw = process.env.DB_PORT;
const dbName = process.env.DB_NAME;
const dbUser = process.env.DB_USER;
const dbPassword = process.env.DB_PASSWORD;

if (!dbHost) {
  throw new Error('DB_HOST must be set in environment variables.');
}
if (!dbName) {
  throw new Error('DB_NAME must be set in environment variables.');
}
if (!dbUser) {
  throw new Error('DB_USER must be set in environment variables.');
}
if (!dbPassword) {
  throw new Error('DB_PASSWORD must be set in environment variables.');
}

const dbPort = dbPortRaw ? Number(dbPortRaw) : 3306;

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'mysql',
  dbCredentials: {
    host: dbHost,
    port: Number.isFinite(dbPort) && dbPort > 0 ? dbPort : 3306,
    user: dbUser,
    password: dbPassword,
    database: dbName,
  },
  verbose: true,
});
