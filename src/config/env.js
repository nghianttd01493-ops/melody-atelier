const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '../..');
const ENV_PATH = path.join(ROOT_DIR, '.env');

let loaded = false;

function loadEnv() {
  if (loaded) return;
  loaded = true;

  if (!fs.existsSync(ENV_PATH)) return;
  const content = fs.readFileSync(ENV_PATH, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnv();

module.exports = {
  ROOT_DIR,
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DB_CLIENT: (process.env.DB_CLIENT || 'sqlite').toLowerCase(),
  DB_SQLITE_PATH: path.resolve(
    ROOT_DIR,
    process.env.DB_SQLITE_PATH || 'database/melody_music.sqlite'
  ),
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: Number(process.env.DB_PORT) || 3306,
  DB_SERVER: process.env.DB_SERVER || 'LAPTOP-5FIPGIO1\\SQLEXPRESS',
  DB_MSSQL_PORT: process.env.DB_MSSQL_PORT ? Number(process.env.DB_MSSQL_PORT) : null,
  DB_ENCRYPT: String(process.env.DB_ENCRYPT || 'false').toLowerCase() === 'true',
  DB_TRUST_SERVER_CERT: String(process.env.DB_TRUST_SERVER_CERT || 'true').toLowerCase() !== 'false',
  DB_USER: process.env.DB_USER || 'sa',
  DB_PASSWORD: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
  DB_NAME: process.env.DB_NAME || 'melody_music',
  SESSION_SECRET: process.env.SESSION_SECRET || 'melody-atelier-session-secret-2026',
};
