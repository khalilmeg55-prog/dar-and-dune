// Base PostgreSQL locale (vraie instance via embedded-postgres) pour le developpement.
// Usage : npm run db:local            (demarre sur le port 54329, donnees dans .netlify/local-db)
//         npm run db:local -- --reset (efface et rejoue toutes les migrations)
//         npm run db:local -- --migrate-only (applique les migrations puis s'arrete)
import fs from 'node:fs/promises';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

const port = Number(process.env.LOCAL_DB_PORT || 54329);
const user = 'postgres';
const password = process.env.LOCAL_DB_PASSWORD || 'postgres';
const directory = process.env.LOCAL_DB_DIR || path.join(process.cwd(), '.netlify', 'local-db');
const migrationsDir = path.join(process.cwd(), 'netlify', 'database', 'migrations');
const reset = process.argv.includes('--reset');
const migrateOnly = process.argv.includes('--migrate-only');

const dataFile = path.join(directory, 'PG_VERSION');

async function exists(target) {
  return fs
    .access(target)
    .then(() => true)
    .catch(() => false);
}

async function applyMigrations(connectionString) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS "_local_migrations" (
        "name" TEXT PRIMARY KEY,
        "appliedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    const done = await client.query('SELECT "name" FROM "_local_migrations"');
    const applied = new Set(done.rows.map((row) => row.name));

    const files = (await fs.readdir(migrationsDir))
      .filter((name) => name.endsWith('.sql'))
      .sort((a, b) => a.localeCompare(b));

    const newlyApplied = [];
    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO "_local_migrations" ("name") VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw new Error(`Migration ${file} en echec : ${error.message}`);
      }
      newlyApplied.push(file);
    }
    return newlyApplied;
  } finally {
    await client.end().catch(() => {});
  }
}

if (reset) {
  try {
    await fs.rm(directory, { recursive: true, force: true });
    console.log('[db:local] Base reinitialisee.');
  } catch (error) {
    console.error(
      '[db:local] Impossible de supprimer la base : arretez le serveur local (Ctrl+C) avant --reset.',
      error.message
    );
    process.exit(1);
  }
}

const debug = process.env.LOCAL_DB_DEBUG === '1';

const db = new EmbeddedPostgres({
  databaseDir: directory,
  port,
  user,
  password,
  authMethod: 'password',
  // UTF8 indispensable pour les textes arabes (nameAr, titleAr, descriptionAr...).
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  persistent: true,
  autoRehydrateSymlinks: true,
  onLog: (message) => {
    if (debug) process.stdout.write(`[pg] ${message}`);
  },
  onError: (error) => console.error('[db:local]', error instanceof Error ? error.message : error)
});

const connectionString = `postgresql://${user}:${password}@localhost:${port}/postgres`;

try {
  if (!(await exists(dataFile))) {
    await fs.mkdir(directory, { recursive: true });
    await db.initialise();
  }
  await db.start();
  const applied = await applyMigrations(connectionString);
  console.log(`[db:local] PostgreSQL local pret : postgresql://${user}:***@localhost:${port}/postgres`);
  console.log(
    applied.length > 0
      ? `[db:local] Migrations appliquees : ${applied.join(', ')}`
      : '[db:local] Schema deja a jour.'
  );

  if (migrateOnly) {
    await db.stop();
    process.exit(0);
  }

  console.log('[db:local] Laissez ce terminal ouvert. Ctrl+C pour arreter.');

  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    await db.stop().catch(() => {});
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
} catch (error) {
  console.error('[db:local] Echec du demarrage :', error);
  await Promise.race([db.stop().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 2000))]);
  process.exit(1);
}
