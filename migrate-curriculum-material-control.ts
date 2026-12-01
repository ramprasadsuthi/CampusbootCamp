import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'talentedge',
  waitForConnections: true,
  connectionLimit: 2,
});

const version = '20261201_college_material_add_control_v1';
const name = 'Platform control for college-added curriculum materials';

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
    const [workspaceTable]: any = await pool.execute(
      `SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Workspaces' LIMIT 1`,
    );
    if (!workspaceTable.length) throw new Error('Workspaces table is missing. Run npm run db:migrate-auth first.');
    const [column]: any = await pool.execute(
      `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Workspaces' AND COLUMN_NAME = 'allowCollegeMaterialAdds' LIMIT 1`,
    );
    if (!column.length) await pool.query('ALTER TABLE Workspaces ADD COLUMN allowCollegeMaterialAdds TINYINT(1) NOT NULL DEFAULT 0');
    await pool.execute('INSERT IGNORE INTO SchemaMigrations (version, name, checksum) VALUES (?, ?, ?)', [version, name, checksum]);
    console.log('College-added curriculum materials are disabled by default and platform-controlled.');
  } finally {
    await pool.execute('SELECT RELEASE_LOCK(?)', [lockName]);
  }
}

migrate()
  .catch((error) => { console.error('Curriculum material control migration failed:', error); process.exitCode = 1; })
  .finally(async () => pool.end());
