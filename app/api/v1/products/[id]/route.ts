import { getSql } from '@/lib/db';
import { ProductUpdateSchema } from '@/lib/validation';
import { json, badRequest, notFound } from '@/lib/http';

function idFromParams(params: { id: string }) {
  const id = parseInt(params.id, 10);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const id = idFromParams(params);
  if (!id) return badRequest('Invalid id');

  const sql = await getSql();
  const rows = await sql`SELECT id, created_date, last_modified_date, created_by, modified_by, code, name, description, category_id, product_type, specifications, standard_time, unit, is_active FROM products WHERE id = ${id}`;
  if (!rows.length) return notFound('Product not found');
  return json(rows[0]);
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const id = idFromParams(params);
  if (!id) return badRequest('Invalid id');
  const body = await request.json().catch(() => null);
  const parsed = ProductUpdateSchema.safeParse(body);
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
  if (v.description !== undefined) { fields.push(`description = $${i++}`); values.push(v.description); }
  if (v.categoryId !== undefined) { fields.push(`category_id = $${i++}`); values.push(v.categoryId); }
  if (v.productType !== undefined) { fields.push(`product_type = $${i++}::product_type`); values.push(v.productType); }
  if (v.specifications !== undefined) { fields.push(`specifications = $${i++}`); values.push(v.specifications); }
  if (v.standardTime !== undefined) { fields.push(`standard_time = $${i++}`); values.push(v.standardTime); }
  if (v.unit !== undefined) { fields.push(`unit = $${i++}`); values.push(v.unit); }
  if (v.isActive !== undefined) { fields.push(`is_active = $${i++}`); values.push(v.isActive); }
  // always update last_modified_date
  fields.push(`last_modified_date = now()`);

  if (!fields.length) return badRequest('No fields provided');

  const sql = await getSql();
  try {
    const rows = await sql(
      `UPDATE products SET ${fields.join(', ')} WHERE id = $${i} RETURNING id, created_date, last_modified_date, created_by, modified_by, code, name, description, category_id, product_type, specifications, standard_time, unit, is_active`,
      [...values, id]
    );
    if (!rows.length) return notFound('Product not found');
    return json(rows[0]);
  } catch (e: any) {
    return badRequest('Failed to update product', { message: e?.message });
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const id = idFromParams(params);
  if (!id) return badRequest('Invalid id');

  const sql = await getSql();
  const rows = await sql`DELETE FROM products WHERE id = ${id} RETURNING id`;
  if (!rows.length) return notFound('Product not found');
  return json({ success: true });
}
