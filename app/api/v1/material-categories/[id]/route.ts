import { getSql } from '@/lib/db';
import { json, badRequest, notFound } from '@/lib/http';
import { MaterialCategoryUpdateSchema } from '@/lib/validation';

function idFromParams(params: { id: string }) {
  const id = parseInt(params.id, 10);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const id = idFromParams(params);
  if (!id) return badRequest('Invalid id');

  const sql = await getSql();
  const rows = await sql`SELECT 
    id,
    created_date AS "createdDate",
    last_modified_date AS "lastModifiedDate",
    created_by AS "createdBy",
    modified_by AS "modifiedBy",
    code,
    name,
    detail_name AS "detailName",
    description,
    specifications,
    safety_stock_number AS "safetyStockNumber",
    unit,
    type,
    is_active AS "isActive"
  FROM material_categories WHERE id = ${id}`;
  if (!rows.length) return notFound('Material category not found');
  return json(rows[0]);
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const id = idFromParams(params);
  if (!id) return badRequest('Invalid id');

  const body = await request.json().catch(() => null);
  const parsed = MaterialCategoryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest('Invalid body', parsed.error.flatten());
  }
  const v = parsed.data;

  const fields: string[] = [];
  const values: any[] = [];
  let i = 1;
  if (v.createdBy !== undefined) { fields.push(`created_by = $${i++}`); values.push(v.createdBy); }
  if (v.modifiedBy !== undefined) { fields.push(`modified_by = $${i++}`); values.push(v.modifiedBy); }
  if (v.code !== undefined) { fields.push(`code = $${i++}`); values.push(v.code); }
  if (v.name !== undefined) { fields.push(`name = $${i++}`); values.push(v.name); }
  if (v.detailName !== undefined) { fields.push(`detail_name = $${i++}`); values.push(v.detailName); }
  if (v.description !== undefined) { fields.push(`description = $${i++}`); values.push(v.description); }
  if (v.specifications !== undefined) { fields.push(`specifications = $${i++}`); values.push(v.specifications); }
  if (v.safetyStockNumber !== undefined) { fields.push(`safety_stock_number = $${i++}`); values.push(v.safetyStockNumber); }
  if (v.unit !== undefined) { fields.push(`unit = $${i++}`); values.push(v.unit); }
  if (v.type !== undefined) { fields.push(`type = $${i++}`); values.push(v.type); }
  if (v.isActive !== undefined) { fields.push(`is_active = $${i++}`); values.push(v.isActive); }
  fields.push(`last_modified_date = now()`);

  if (!fields.length) return badRequest('No fields provided');

  const sql = await getSql();
  try {
    const rows = await sql(
      `UPDATE material_categories SET ${fields.join(', ')} WHERE id = $${i} RETURNING 
        id,
        created_date AS "createdDate",
        last_modified_date AS "lastModifiedDate",
        created_by AS "createdBy",
        modified_by AS "modifiedBy",
        code,
        name,
        detail_name AS "detailName",
        description,
        specifications,
        safety_stock_number AS "safetyStockNumber",
        unit,
        type,
        is_active AS "isActive"`,
      [...values, id]
    );
    if (!rows.length) return notFound('Material category not found');
    return json(rows[0]);
  } catch (e: any) {
    return badRequest('Failed to update material category', { message: e?.message });
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const id = idFromParams(params);
  if (!id) return badRequest('Invalid id');

  const sql = await getSql();
  const rows = await sql`DELETE FROM material_categories WHERE id = ${id} RETURNING id`;
  if (!rows.length) return notFound('Material category not found');
  return json({ success: true });
}


