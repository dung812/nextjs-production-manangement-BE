import { neon } from '@neondatabase/serverless';
import 'dotenv/config';

const sql = neon(process.env.DATABASE_URL || '');

async function main() {
  // Ensure enum type exists (avoid IF NOT EXISTS which can fail in some envs)
  const typeExists = await sql`SELECT 1 FROM pg_type WHERE typname = 'product_type'`;
  if (!typeExists.length) {
    await sql`CREATE TYPE product_type AS ENUM ('finished','semi_finished','raw_material')`;
  }
  await sql`CREATE TABLE IF NOT EXISTS products (
    id serial PRIMARY KEY,
    created_date timestamptz NOT NULL DEFAULT now(),
    last_modified_date timestamptz NOT NULL DEFAULT now(),
    created_by text,
    modified_by text,
    code text UNIQUE NOT NULL,
    name text NOT NULL,
    description text,
    category_id integer NOT NULL DEFAULT 0,
    product_type product_type NOT NULL DEFAULT 'finished',
    specifications text,
    standard_time integer NOT NULL DEFAULT 0,
    unit text NOT NULL DEFAULT 'pcs',
    is_active boolean NOT NULL DEFAULT true
  )`;

  const rows = await sql`SELECT COUNT(*)::int AS c FROM products`;
  if (rows[0].c > 0) {
    console.log('Already seeded.');
    return;
  }
  const types = ['finished','semi_finished','raw_material'];
  for (let i=1;i<=20;i++) {
    const code = 'P' + String(i).padStart(4,'0');
    const name = 'Sample ' + i;
    const pt = types[i % types.length];
    await sql`
      INSERT INTO products (code, name, description, category_id, product_type, specifications, standard_time, unit, is_active)
      VALUES (${code}, ${name}, ${'Desc '+i}, ${i%4}, ${pt}::product_type, ${'Spec '+i}, ${i*5}, 'pcs', ${i%2===0})
      ON CONFLICT (code) DO NOTHING
    `;
  }
  console.log('Seed complete.');
}

main().catch((e)=>{ console.error(e); process.exit(1); });
