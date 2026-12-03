import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

dotenv.config();
const pool = mysql.createPool({ host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '', database: process.env.DB_NAME || 'talentedge', waitForConnections: true, connectionLimit: 2 });
const version = '20261203_platform_admin_password_login_v1';
const name = 'Allow password-only platform admin accounts';

async function migrate() {
  const checksum = createHash('sha256').update(await readFile(fileURLToPath(import.meta.url))).digest('hex');
  await pool.query(`CREATE TABLE IF NOT EXISTS SchemaMigrations (
    version VARCHAR(64) PRIMARY KEY, name VARCHAR(191) NOT NULL, checksum CHAR(64) NOT NULL,
    appliedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  const [applied]: any = await pool.execute('SELECT checksum FROM SchemaMigrations WHERE version = ?', [version]);
  if (applied.length && applied[0].checksum !== checksum) throw new Error(`Migration ${version} checksum changed. Create a new version.`);
  const lockName = `talentedge:migrate:${process.env.DB_NAME || 'talentedge'}`;
  const [lock]: any = await pool.execute('SELECT GET_LOCK(?, 30) AS acquired', [lockName]);
  if (Number(lock[0]?.acquired) !== 1) throw new Error('Could not acquire the database migration lock.');
  try {
    const [table]: any = await pool.execute(`SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'PlatformAdminAccounts' LIMIT 1`);
    if (!table.length) throw new Error('PlatformAdminAccounts is missing. Run npm run db:migrate-auth first.');
    await pool.query('ALTER TABLE PlatformAdminAccounts MODIFY COLUMN totpSecretEncrypted VARCHAR(512) NULL DEFAULT NULL');
    await pool.execute('INSERT IGNORE INTO SchemaMigrations (version, name, checksum) VALUES (?, ?, ?)', [version, name, checksum]);
    console.log('Platform administrator accounts may now authenticate with email and password only.');
  } finally { await pool.execute('SELECT RELEASE_LOCK(?)', [lockName]); }
}

migrate().catch((error) => { console.error('Platform admin password-login migration failed:', error); process.exitCode = 1; }).finally(async () => pool.end());
