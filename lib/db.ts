import { neon } from '@neondatabase/serverless';
import { getConfig } from './config';
import { randomUUID } from 'crypto';

type ProductType = 'finished' | 'semi_finished' | 'raw_material';

export type Product = {
  id: number;
  createdDate: string; // ISO
  lastModifiedDate: string; // ISO
  createdBy: string | null;
  modifiedBy: string | null;
  code: string;
  name: string;
  description: string | null;
  categoryId: number;
  productType: ProductType;
  specifications: string | null;
  standardTime: number;
  unit: string;
  isActive: boolean;
};

let initialized = false;
let initializing: Promise<void> | null = null;

export async function getSql() {
  const { databaseUrl } = getConfig();
  const sql = neon(databaseUrl);
  if (!initialized) {
    if (!initializing) initializing = init(sql);
    await initializing;
  }
  return sql;
}

async function init(sql: any) {
  // Create enum, table, and a simple meta table for seed flag
  // Some Postgres environments don't support IF NOT EXISTS for CREATE TYPE
  // Check existence via pg_type and create only if missing
  const typeExistsRes = await sql`SELECT 1 FROM pg_type WHERE typname = 'product_type'`;
  const typeExistsRows = Array.isArray(typeExistsRes) ? typeExistsRes : (typeExistsRes?.rows ?? []);
  const typeExists = typeExistsRows.length > 0;
  if (!typeExists) {
    await sql`CREATE TYPE product_type AS ENUM ('finished','semi_finished','raw_material')`;
  }
  await sql`CREATE TABLE IF NOT EXISTS app_meta (
    key text PRIMARY KEY,
    value text NOT NULL
  )`;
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

  // Material categories table
  await sql`CREATE TABLE IF NOT EXISTS material_categories (
    id serial PRIMARY KEY,
    created_date timestamptz NOT NULL DEFAULT now(),
    last_modified_date timestamptz NOT NULL DEFAULT now(),
    created_by text,
    modified_by text,
    code text UNIQUE NOT NULL,
    name text NOT NULL,
    detail_name text NOT NULL,
    description text,
    specifications text,
    safety_stock_number integer NOT NULL DEFAULT 0,
    unit text NOT NULL DEFAULT 'kg',
    type text NOT NULL DEFAULT 'raw_material',
    is_active boolean NOT NULL DEFAULT true
  )`;

  // Product categories table
  await sql`CREATE TABLE IF NOT EXISTS product_categories (
    id serial PRIMARY KEY,
    created_date timestamptz NOT NULL DEFAULT now(),
    last_modified_date timestamptz NOT NULL DEFAULT now(),
    created_by text,
    modified_by text,
    name text UNIQUE NOT NULL,
    description text,
    type text NOT NULL DEFAULT 'other'
  )`;

  // Ensure required columns exist and rename legacy camelCase columns
  const colsRes = await sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products'
  `;
  const cols = Array.isArray(colsRes) ? colsRes : (colsRes?.rows ?? []);
  const colNames = new Set((cols as any[]).map((r: any) => String(r.column_name)));

  function quoteIdent(name: string) {
    return '"' + name.replace(/"/g, '""') + '"';
  }

  async function ensureColumn(snake: string, aliases: string[], addDefinitionSql: string) {
    if (colNames.has(snake)) return;
    const alias = aliases.find(a => colNames.has(a));
    if (alias) {
      await sql(`ALTER TABLE products RENAME COLUMN ${quoteIdent(alias)} TO ${quoteIdent(snake)}`);
      colNames.delete(alias);
      colNames.add(snake);
      return;
    }
    await sql(`ALTER TABLE products ADD COLUMN ${quoteIdent(snake)} ${addDefinitionSql}`);
    colNames.add(snake);
  }

  await ensureColumn('created_date', ['createdDate','createddate'], 'timestamptz NOT NULL DEFAULT now()');
  await ensureColumn('last_modified_date', ['lastModifiedDate','lastmodifieddate'], 'timestamptz NOT NULL DEFAULT now()');
  await ensureColumn('created_by', ['createdBy','createdby'], 'text');
  await ensureColumn('modified_by', ['modifiedBy','modifiedby'], 'text');
  await ensureColumn('category_id', ['categoryId','categoryid'], 'integer NOT NULL DEFAULT 0');
  await ensureColumn('product_type', ['productType','producttype'], `product_type NOT NULL DEFAULT 'finished'`);
  await ensureColumn('standard_time', ['standardTime','standardtime'], 'integer NOT NULL DEFAULT 0');
  await ensureColumn('unit', [], `text NOT NULL DEFAULT 'pcs'`);
  await ensureColumn('is_active', ['isActive','isactive'], 'boolean NOT NULL DEFAULT true');
  await ensureColumn('description', [], 'text');
  await ensureColumn('specifications', [], 'text');

  // Ensure required columns for material_categories and rename legacy camelCase columns
  const colsRes2 = await sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'material_categories'
  `;
  const cols2 = Array.isArray(colsRes2) ? colsRes2 : (colsRes2?.rows ?? []);
  const colNames2 = new Set((cols2 as any[]).map((r: any) => String(r.column_name)));

  async function ensureColumn2(snake: string, aliases: string[], addDefinitionSql: string) {
    if (colNames2.has(snake)) return;
    const alias = aliases.find(a => colNames2.has(a));
    if (alias) {
      await sql(`ALTER TABLE material_categories RENAME COLUMN ${quoteIdent(alias)} TO ${quoteIdent(snake)}`);
      colNames2.delete(alias);
      colNames2.add(snake);
      return;
    }
    await sql(`ALTER TABLE material_categories ADD COLUMN ${quoteIdent(snake)} ${addDefinitionSql}`);
    colNames2.add(snake);
  }

  await ensureColumn2('created_date', ['createdDate','createddate'], 'timestamptz NOT NULL DEFAULT now()');
  await ensureColumn2('last_modified_date', ['lastModifiedDate','lastmodifieddate'], 'timestamptz NOT NULL DEFAULT now()');
  await ensureColumn2('created_by', ['createdBy','createdby'], 'text');
  await ensureColumn2('modified_by', ['modifiedBy','modifiedby'], 'text');
  await ensureColumn2('code', [], 'text UNIQUE NOT NULL');
  await ensureColumn2('name', [], 'text NOT NULL');
  await ensureColumn2('detail_name', ['detailName','detailname'], 'text NOT NULL');
  await ensureColumn2('description', [], 'text');
  await ensureColumn2('specifications', [], 'text');
  await ensureColumn2('safety_stock_number', ['safetyStockNumber','safetystocknumber'], 'integer NOT NULL DEFAULT 0');
  await ensureColumn2('unit', [], `text NOT NULL DEFAULT 'kg'`);
  await ensureColumn2('type', [], `text NOT NULL DEFAULT 'raw_material'`);
  await ensureColumn2('is_active', ['isActive','isactive'], 'boolean NOT NULL DEFAULT true');

  // Ensure required columns for product_categories and rename legacy camelCase columns
  const pcColsRes = await sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'product_categories'
  `;
  const pcCols = Array.isArray(pcColsRes) ? pcColsRes : (pcColsRes?.rows ?? []);
  const pcColNames = new Set((pcCols as any[]).map((r: any) => String(r.column_name)));

  async function ensurePcColumn(snake: string, aliases: string[], addDefinitionSql: string) {
    if (pcColNames.has(snake)) return;
    const alias = aliases.find(a => pcColNames.has(a));
    if (alias) {
      await sql(`ALTER TABLE product_categories RENAME COLUMN ${quoteIdent(alias)} TO ${quoteIdent(snake)}`);
      pcColNames.delete(alias);
      pcColNames.add(snake);
      return;
    }
    await sql(`ALTER TABLE product_categories ADD COLUMN ${quoteIdent(snake)} ${addDefinitionSql}`);
    pcColNames.add(snake);
  }

  await ensurePcColumn('created_date', ['createdDate','createddate'], 'timestamptz NOT NULL DEFAULT now()');
  await ensurePcColumn('last_modified_date', ['lastModifiedDate','lastmodifieddate'], 'timestamptz NOT NULL DEFAULT now()');
  await ensurePcColumn('created_by', ['createdBy','createdby'], 'text');
  await ensurePcColumn('modified_by', ['modifiedBy','modifiedby'], 'text');
  await ensurePcColumn('name', [], 'text UNIQUE NOT NULL');
  await ensurePcColumn('description', [], 'text');
  await ensurePcColumn('type', [], `text NOT NULL DEFAULT 'other'`);

  // BOMs table
  await sql`CREATE TABLE IF NOT EXISTS boms (
    id serial PRIMARY KEY,
    created_date timestamptz NOT NULL DEFAULT now(),
    last_modified_date timestamptz NOT NULL DEFAULT now(),
    created_by text,
    modified_by text,
    root_product_id integer NOT NULL,
    product_id integer,
    product_part_path text NOT NULL,
    quantity_of_prod integer NOT NULL DEFAULT 0,
    material_id text NOT NULL,
    quantity_of_materials integer NOT NULL DEFAULT 0,
    tile_hh text,
    application_date date,
    end_date date,
    tk_vat_tu text,
    tkh text,
    parent_id integer,
    deleted_at timestamptz
  )`;

  // Ensure required columns for boms and rename legacy camelCase columns
  const bColsRes = await sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'boms'
  `;
  const bCols = Array.isArray(bColsRes) ? bColsRes : (bColsRes?.rows ?? []);
  const bColNames = new Set((bCols as any[]).map((r: any) => String(r.column_name)));

  async function ensureBomColumn(snake: string, aliases: string[], addDefinitionSql: string) {
    if (bColNames.has(snake)) return;
    const alias = aliases.find(a => bColNames.has(a));
    if (alias) {
      await sql(`ALTER TABLE boms RENAME COLUMN ${quoteIdent(alias)} TO ${quoteIdent(snake)}`);
      bColNames.delete(alias);
      bColNames.add(snake);
      return;
    }
    await sql(`ALTER TABLE boms ADD COLUMN ${quoteIdent(snake)} ${addDefinitionSql}`);
    bColNames.add(snake);
  }

  await ensureBomColumn('created_date', ['createdDate','createddate'], 'timestamptz NOT NULL DEFAULT now()');
  await ensureBomColumn('last_modified_date', ['lastModifiedDate','lastmodifieddate'], 'timestamptz NOT NULL DEFAULT now()');
  await ensureBomColumn('created_by', ['createdBy','createdby'], 'text');
  await ensureBomColumn('modified_by', ['modifiedBy','modifiedby'], 'text');
  await ensureBomColumn('root_product_id', ['rootProductId','rootproductid'], 'integer NOT NULL');
  await ensureBomColumn('product_id', ['productId','productid'], 'integer');
  await ensureBomColumn('product_part_path', ['productPartPath','productpartpath'], 'text NOT NULL');
  await ensureBomColumn('quantity_of_prod', ['quantityOfProd','quantityofprod'], 'integer NOT NULL DEFAULT 0');
  await ensureBomColumn('material_id', ['materialId','materialid'], 'text NOT NULL');
  await ensureBomColumn('quantity_of_materials', ['quantityOfMaterials','quantityofmaterials'], 'integer NOT NULL DEFAULT 0');
  await ensureBomColumn('tile_hh', ['tileHH','tilehh'], 'text');
  await ensureBomColumn('application_date', ['applicationDate','applicationdate'], 'date');
  await ensureBomColumn('end_date', ['endDate','enddate'], 'date');
  await ensureBomColumn('tk_vat_tu', ['tkVatTu','tkvattu'], 'text');
  await ensureBomColumn('tkh', ['tkh'], 'text');
  await ensureBomColumn('parent_id', ['parentId','parentid'], 'integer');
  await ensureBomColumn('deleted_at', ['deletedAt','deletedat'], 'timestamptz');

  // Optional seed
  const { seedOnStart } = getConfig();
  if (seedOnStart) {
    // Check seeded flag
    const seededRes = await sql`SELECT value FROM app_meta WHERE key = 'seeded'`;
    const seededRows = Array.isArray(seededRes) ? seededRes : (seededRes?.rows ?? []);
    const seeded = seededRows.length ? seededRows[0].value === 'true' : false;
    if (!seeded) {
      const countRes = await sql`SELECT COUNT(*)::int AS c FROM products`;
      const countRows = Array.isArray(countRes) ? countRes : (countRes?.rows ?? []);
      const count = (countRows[0]?.c as number) ?? 0;
      if (count === 0) {
        // Insert mock products
        const types: ProductType[] = ['finished','semi_finished','raw_material'];
        const names = ['Widget', 'Gadget', 'Thingamajig', 'Doohickey', 'Contraption', 'Gizmo', 'Assembler', 'Bracket', 'Sprocket', 'Module'];
        for (let i=1;i<=30;i++) {
          const name = names[i % names.length] + ' ' + i;
          const code = 'P' + String(i).padStart(4,'0');
          const pt = types[i % types.length];
          const isActive = i % 5 !== 0;
          await sql`
            INSERT INTO products (code, name, description, category_id, product_type, specifications, standard_time, unit, is_active)
            VALUES (${code}, ${name}, ${'Sample product '+i}, ${i % 3}, ${pt}::product_type, ${'Spec '+i}, ${i*10}, ${'pcs'}, ${isActive})
            ON CONFLICT (code) DO NOTHING
          `;
        }
        await sql`INSERT INTO app_meta (key, value) VALUES ('seeded','true') ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
      }
    }
  }
  initialized = true;
}
