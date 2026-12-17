import fs from 'fs';
import path from 'path';

const MIGRATIONS_DIR = path.join(__dirname, '..', 'prisma', 'migrations');

function readAllMigrations(): string {
  return fs
    .readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(MIGRATIONS_DIR, d.name, 'migration.sql'))
    .filter((f) => fs.existsSync(f))
    .map((f) => fs.readFileSync(f, 'utf8'))
    .join('\n');
}

describe('RLS on every table', () => {
  const sql = readAllMigrations();
  const created = [...sql.matchAll(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?(?:"public"\.)?"([^"]+)"/gi)].map((m) => m[1]);
  const enabled = new Set(
    [...sql.matchAll(/ALTER TABLE\s+(?:IF EXISTS\s+)?(?:"public"\.)?"([^"]+)"\s+ENABLE ROW LEVEL SECURITY/gi)].map((m) => m[1]),
  );

  it('finds the tables', () => {
    expect(created.length).toBeGreaterThan(0);
  });

  it.each(created)('%s has RLS enabled in a migration', (table) => {
    expect(enabled.has(table)).toBe(true);
  });
});
