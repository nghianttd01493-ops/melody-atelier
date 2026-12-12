const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const env = require('./env');

const SCHEMA_SQLITE_PATH = path.join(env.ROOT_DIR, 'database/migrations/001_schema_sqlite.sql');
const SCHEMA_MSSQL_PATH = path.join(env.ROOT_DIR, 'database/migrations/melody_schema_and_seed.sql');

let sqliteDb = null;
let mysqlPool = null;
let mssqlPoolPromise = null;
let txQueue = Promise.resolve();

function normalizeParams(params = []) {
  return params.map((v) => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v instanceof Date) return v.toISOString();
    return v;
  });
}

function formatMssqlDate(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
}

function normalizeRow(row) {
  if (!row) return null;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (v instanceof Date) {
      out[k] = formatMssqlDate(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function getSqliteInstance() {
  if (sqliteDb) return sqliteDb;
  const dir = path.dirname(env.DB_SQLITE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  sqliteDb = new DatabaseSync(env.DB_SQLITE_PATH);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  return sqliteDb;
}

function getMysqlPool() {
  if (mysqlPool) return mysqlPool;
  let mysql;
  try {
    mysql = require('mysql2/promise');
  } catch {
    throw new Error(
      'DB_CLIENT=mysql nhưng chưa cài gói mysql2. Hãy chạy "npm install mysql2" hoặc chuyển DB_CLIENT trong file .env.'
    );
  }
  mysqlPool = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
  });
  return mysqlPool;
}

function requireMssql() {
  try {
    return require('mssql');
  } catch {
    throw new Error(
      'DB_CLIENT=mssql nhưng chưa cài gói mssql. Hãy chạy "npm install mssql".'
    );
  }
}

function buildMssqlConfig({ database = env.DB_NAME, forcePort = null } = {}) {
  const rawServer = String(env.DB_SERVER || 'localhost').trim();
  let server = rawServer;
  let instanceName = null;

  if (rawServer.includes('\\')) {
    const parts = rawServer.split('\\');
    server = parts[0] || 'localhost';
    instanceName = parts[1] || null;
  }

  const config = {
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    server,
    database,
    connectionTimeout: 10000,
    requestTimeout: 15000,
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000,
    },
    options: {
      encrypt: env.DB_ENCRYPT,
      trustServerCertificate: env.DB_TRUST_SERVER_CERT,
      enableArithAbort: true,
    },
  };

  const portToUse = forcePort || env.DB_MSSQL_PORT;
  if (portToUse) {
    config.port = Number(portToUse);
  } else if (instanceName) {
    config.options.instanceName = instanceName;
  }

  return config;
}

async function connectMssqlWithFallback(database = env.DB_NAME) {
  const mssql = requireMssql();
  const primaryConfig = buildMssqlConfig({ database });
  try {
    const pool = new mssql.ConnectionPool(primaryConfig);
    return await pool.connect();
  } catch (primaryErr) {
    // Fallback to TCP 1433 on localhost if SQL Server Browser (UDP 1434) is stopped
    if (!env.DB_MSSQL_PORT && primaryConfig.options.instanceName) {
      try {
        const fallbackConfig = buildMssqlConfig({ database, forcePort: 1433 });
        fallbackConfig.server = '127.0.0.1';
        delete fallbackConfig.options.instanceName;
        const fallbackPool = new mssql.ConnectionPool(fallbackConfig);
        return await fallbackPool.connect();
      } catch {
        throw primaryErr;
      }
    }
    throw primaryErr;
  }
}

function getMssqlPool() {
  if (!mssqlPoolPromise) {
    mssqlPoolPromise = connectMssqlWithFallback(env.DB_NAME).catch((err) => {
      mssqlPoolPromise = null;
      throw err;
    });
  }
  return mssqlPoolPromise;
}

/**
 * Translates common SQLite/MySQL query syntax used in models to valid SQL Server T-SQL.
 */
function translateSqlForMssql(sql) {
  let out = String(sql);

  // 1. Date/time functions & CAST(... AS TEXT)
  out = out.replace(/\bdatetime\(\s*'now'\s*\)/gi, 'SYSDATETIME()');
  out = out.replace(/\bdate\(\s*'now'\s*\)/gi, 'CONVERT(VARCHAR(10), SYSDATETIME(), 23)');
  out = out.replace(/\bdate\(\s*([a-zA-Z0-9_.]+)\s*\)/gi, 'CONVERT(VARCHAR(10), $1, 23)');
  out = out.replace(/\bCAST\(\s*([a-zA-Z0-9_.]+)\s+AS\s+TEXT\s*\)/gi, 'CAST($1 AS NVARCHAR(50))');

  // 2. Replace positional ? placeholders (outside single-quoted strings) with @p0, @p1, ...
  //    and ensure any non-ASCII string literal gets an N'...' prefix for SQL Server NVARCHAR matching
  let paramIndex = 0;
  let result = '';
  let i = 0;
  while (i < out.length) {
    const ch = out[i];
    if (ch === "'") {
      const hasNPrefix = i > 0 && (out[i - 1] === 'N' || out[i - 1] === 'n') && (i === 1 || !/[a-zA-Z0-9_]/.test(out[i - 2]));
      let j = i + 1;
      let literal = "'";
      let hasNonAscii = false;
      while (j < out.length) {
        const c = out[j];
        if (c.charCodeAt(0) > 127) hasNonAscii = true;
        if (c === "'") {
          literal += "'";
          if (out[j + 1] === "'") {
            literal += "'";
            j += 2;
            continue;
          }
          j += 1;
          break;
        }
        literal += c;
        j += 1;
      }
      result += (hasNonAscii && !hasNPrefix ? 'N' : '') + literal;
      i = j;
    } else if (ch === '?') {
      result += `@p${paramIndex}`;
      paramIndex += 1;
      i += 1;
    } else {
      result += ch;
      i += 1;
    }
  }
  out = result;

  // 3. LIMIT x OFFSET y -> OFFSET y ROWS FETCH NEXT x ROWS ONLY
  out = out.replace(
    /\bLIMIT\s+(@p\d+|\d+)\s+OFFSET\s+(@p\d+|\d+)\b/gi,
    (_, lim, off) => `OFFSET ${off} ROWS FETCH NEXT ${lim} ROWS ONLY`
  );

  // 4. Standalone LIMIT x -> OFFSET 0 ROWS FETCH NEXT x ROWS ONLY
  out = out.replace(/\bLIMIT\s+(@p\d+|\d+)\b/gi, (_, lim) => {
    const hasOrderBy = /\bORDER\s+BY\b/i.test(out);
    return `${hasOrderBy ? '' : 'ORDER BY (SELECT NULL) '}OFFSET 0 ROWS FETCH NEXT ${lim} ROWS ONLY`;
  });

  return out;
}

function bindMssqlParams(request, params = []) {
  const safeParams = normalizeParams(params);
  safeParams.forEach((val, idx) => {
    request.input(`p${idx}`, val);
  });
}

async function runMssqlQuery(target, sql, params = []) {
  const translated = translateSqlForMssql(sql);
  const request = target.request ? target.request() : new (requireMssql().Request)(target);
  bindMssqlParams(request, params);
  const res = await request.query(translated);
  return (res.recordset || []).map(normalizeRow);
}

async function runMssqlExecute(target, sql, params = []) {
  let translated = translateSqlForMssql(sql);
  const isInsert = /^\s*INSERT\b/i.test(translated) && !/SCOPE_IDENTITY/i.test(translated);
  if (isInsert) {
    translated = `${translated.replace(/;\s*$/, '')}; SELECT CAST(SCOPE_IDENTITY() AS BIGINT) AS insertId;`;
  }
  const request = target.request ? target.request() : new (requireMssql().Request)(target);
  bindMssqlParams(request, params);
  const res = await request.query(translated);
  const insertId = isInsert ? Number(res.recordset?.[0]?.insertId || 0) : 0;
  const affectedRows = Number(res.rowsAffected?.[0] || 0);
  return { insertId, affectedRows };
}

async function initSchema() {
  if (env.DB_CLIENT === 'mssql') {
    // Ensure target database exists on SQL Server
    const masterPool = await connectMssqlWithFallback('master');
    try {
      const safeDbName = env.DB_NAME.replace(/]/g, ']]');
      await masterPool.request().query(
        `IF DB_ID(N'${env.DB_NAME.replace(/'/g, "''")}') IS NULL CREATE DATABASE [${safeDbName}];`
      );
    } finally {
      await masterPool.close();
    }

    const pool = await getMssqlPool();
    const check = await pool.request().query("SELECT OBJECT_ID(N'dbo.users', N'U') AS objId");
    if (!check.recordset?.[0]?.objId && fs.existsSync(SCHEMA_MSSQL_PATH)) {
      const fullSql = fs.readFileSync(SCHEMA_MSSQL_PATH, 'utf8');
      // Run only CREATE TABLE batches (between BƯỚC 2 and BƯỚC 3) so seed.js can seed real scrypt hashes
      const step2Idx = fullSql.indexOf('-- BƯỚC 2:');
      const step3Idx = fullSql.indexOf('-- BƯỚC 3:');
      const ddlSection =
        step2Idx !== -1 && step3Idx !== -1 ? fullSql.slice(step2Idx, step3Idx) : fullSql;
      const batches = ddlSection
        .split(/^\s*GO\s*$/im)
        .map((b) => b.trim())
        .filter((b) => b && /\bCREATE\s+TABLE\b/i.test(b));
      for (const batch of batches) {
        await pool.request().batch(batch);
      }
    }
    return;
  }

  if (env.DB_CLIENT === 'mysql') {
    const pool = getMysqlPool();
    await pool.query('SELECT 1');
    return;
  }

  const db = getSqliteInstance();
  const sql = fs.readFileSync(SCHEMA_SQLITE_PATH, 'utf8');
  db.exec(sql);
}

/**
 * Execute a SELECT query and return an array of plain row objects.
 */
async function query(sql, params = []) {
  if (env.DB_CLIENT === 'mssql') {
    const pool = await getMssqlPool();
    return runMssqlQuery(pool, sql, params);
  }
  const safeParams = normalizeParams(params);
  if (env.DB_CLIENT === 'mysql') {
    const [rows] = await getMysqlPool().execute(sql, safeParams);
    return rows;
  }
  const db = getSqliteInstance();
  const rows = db.prepare(sql).all(...safeParams);
  return rows.map((r) => ({ ...r }));
}

/**
 * Execute a SELECT query and return the first row or null.
 */
async function queryOne(sql, params = []) {
  if (env.DB_CLIENT === 'mssql') {
    const rows = await query(sql, params);
    return rows[0] || null;
  }
  const safeParams = normalizeParams(params);
  if (env.DB_CLIENT === 'mysql') {
    const [rows] = await getMysqlPool().execute(sql, safeParams);
    return rows[0] || null;
  }
  const db = getSqliteInstance();
  const row = db.prepare(sql).get(...safeParams);
  return row ? { ...row } : null;
}

/**
 * Execute an INSERT / UPDATE / DELETE statement.
 * Returns { insertId, affectedRows }.
 */
async function execute(sql, params = []) {
  if (env.DB_CLIENT === 'mssql') {
    const pool = await getMssqlPool();
    return runMssqlExecute(pool, sql, params);
  }
  const safeParams = normalizeParams(params);
  if (env.DB_CLIENT === 'mysql') {
    const [result] = await getMysqlPool().execute(sql, safeParams);
    return {
      insertId: Number(result.insertId || 0),
      affectedRows: Number(result.affectedRows || 0),
    };
  }
  const db = getSqliteInstance();
  const result = db.prepare(sql).run(...safeParams);
  return {
    insertId: Number(result.lastInsertRowid || 0),
    affectedRows: Number(result.changes || 0),
  };
}

/**
 * Run an async callback inside a database transaction.
 */
function transaction(fn) {
  if (env.DB_CLIENT === 'mssql') {
    return (async () => {
      const mssql = requireMssql();
      const pool = await getMssqlPool();
      const sqlTx = new mssql.Transaction(pool);
      await sqlTx.begin();
      try {
        const tx = {
          query: (sql, params = []) => runMssqlQuery(sqlTx, sql, params),
          queryOne: async (sql, params = []) => {
            const rows = await runMssqlQuery(sqlTx, sql, params);
            return rows[0] || null;
          },
          execute: (sql, params = []) => runMssqlExecute(sqlTx, sql, params),
          raw: async (batchSql) => {
            const req = new mssql.Request(sqlTx);
            return req.batch(batchSql);
          },
        };
        const out = await fn(tx);
        await sqlTx.commit();
        return out;
      } catch (err) {
        try {
          await sqlTx.rollback();
        } catch {
          // Ignore rollback failure if already rolled back
        }
        throw err;
      }
    })();
  }

  if (env.DB_CLIENT === 'mysql') {
    return (async () => {
      const conn = await getMysqlPool().getConnection();
      try {
        await conn.beginTransaction();
        const tx = {
          query: async (sql, params = []) => {
            const [rows] = await conn.execute(sql, normalizeParams(params));
            return rows;
          },
          queryOne: async (sql, params = []) => {
            const [rows] = await conn.execute(sql, normalizeParams(params));
            return rows[0] || null;
          },
          execute: async (sql, params = []) => {
            const [result] = await conn.execute(sql, normalizeParams(params));
            return {
              insertId: Number(result.insertId || 0),
              affectedRows: Number(result.affectedRows || 0),
            };
          },
        };
        const out = await fn(tx);
        await conn.commit();
        return out;
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    })();
  }

  const run = async () => {
    const db = getSqliteInstance();
    db.exec('BEGIN IMMEDIATE');
    try {
      const tx = { query, queryOne, execute };
      const out = await fn(tx);
      db.exec('COMMIT');
      return out;
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // Ignore rollback failure if connection already rolled back
      }
      throw err;
    }
  };

  const next = txQueue.then(run, run);
  txQueue = next.catch(() => {});
  return next;
}

async function closeDatabase() {
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  if (mysqlPool) {
    await mysqlPool.end();
    mysqlPool = null;
  }
  if (mssqlPoolPromise) {
    try {
      const pool = await mssqlPoolPromise;
      await pool.close();
    } catch {
      // Ignore close error
    }
    mssqlPoolPromise = null;
  }
}

module.exports = {
  client: env.DB_CLIENT,
  sqlitePath: env.DB_SQLITE_PATH,
  server: env.DB_SERVER,
  databaseName: env.DB_NAME,
  initSchema,
  query,
  queryOne,
  execute,
  transaction,
  closeDatabase,
};
