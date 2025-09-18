import { getSql } from '@/lib/db';
import { json, badRequest, notFound } from '@/lib/http';
import { BomUpdateSchema } from '@/lib/validation';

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
    root_product_id AS "rootProductId",
    product_id AS "productId",
    product_part_path AS "productPartPath",
    quantity_of_prod AS "quantityOfProd",
    material_id AS "materialId",
    quantity_of_materials AS "quantityOfMaterials",
    tile_hh AS "tileHH",
    application_date AS "applicationDate",
    end_date AS "endDate",
    tk_vat_tu AS "tkVatTu",
    tkh,
    parent_id AS "parentId"
  FROM boms WHERE id = ${id}`;
  if (!rows.length) return notFound('BOM not found');
  return json(rows[0]);
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const id = idFromParams(params);
  if (!id) return badRequest('Invalid id');
  const body = await request.json().catch(() => null);
  const parsed = BomUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest('Invalid body', parsed.error.flatten());
  }
  const v = parsed.data;

  const fields: string[] = [];
  const values: any[] = [];
  let i = 1;
  if (v.createdBy !== undefined) { fields.push(`created_by = $${i++}`); values.push(v.createdBy); }
  if (v.modifiedBy !== undefined) { fields.push(`modified_by = $${i++}`); values.push(v.modifiedBy); }
  if (v.rootProductId !== undefined) { fields.push(`root_product_id = $${i++}`); values.push(v.rootProductId); }
  if (v.productId !== undefined) { fields.push(`product_id = $${i++}`); values.push(v.productId); }
  if (v.productPartPath !== undefined) { fields.push(`product_part_path = $${i++}`); values.push(v.productPartPath); }
  if (v.quantityOfProd !== undefined) { fields.push(`quantity_of_prod = $${i++}`); values.push(v.quantityOfProd); }
  if (v.materialId !== undefined) { fields.push(`material_id = $${i++}`); values.push(v.materialId); }
  if (v.quantityOfMaterials !== undefined) { fields.push(`quantity_of_materials = $${i++}`); values.push(v.quantityOfMaterials); }
  if (v.tileHH !== undefined) { fields.push(`tile_hh = $${i++}`); values.push(v.tileHH); }
  if (v.applicationDate !== undefined) { fields.push(`application_date = $${i++}`); values.push(v.applicationDate); }
  if (v.endDate !== undefined) { fields.push(`end_date = $${i++}`); values.push(v.endDate); }
  if (v.tkVatTu !== undefined) { fields.push(`tk_vat_tu = $${i++}`); values.push(v.tkVatTu); }
  if (v.tkh !== undefined) { fields.push(`tkh = $${i++}`); values.push(v.tkh); }
  if (v.parentId !== undefined) { fields.push(`parent_id = $${i++}`); values.push(v.parentId); }
  fields.push(`last_modified_date = now()`);

  if (!fields.length) return badRequest('No fields provided');

  const sql = await getSql();
  try {
    const rows = await sql(
      `UPDATE boms SET ${fields.join(', ')} WHERE id = $${i} RETURNING 
        id,
        created_date AS "createdDate",
        last_modified_date AS "lastModifiedDate",
        created_by AS "createdBy",
        modified_by AS "modifiedBy",
        root_product_id AS "rootProductId",
        product_id AS "productId",
        product_part_path AS "productPartPath",
        quantity_of_prod AS "quantityOfProd",
        material_id AS "materialId",
        quantity_of_materials AS "quantityOfMaterials",
        tile_hh AS "tileHH",
        application_date AS "applicationDate",
        end_date AS "endDate",
        tk_vat_tu AS "tkVatTu",
        tkh,
        parent_id AS "parentId"`,
      [...values, id]
    );
    if (!rows.length) return notFound('BOM not found');
    return json(rows[0]);
  } catch (e: any) {
    return badRequest('Failed to update BOM', { message: e?.message });
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const id = idFromParams(params);
  if (!id) return badRequest('Invalid id');

  const sql = await getSql();
  const rows = await sql`DELETE FROM boms WHERE id = ${id} RETURNING id`;
  if (!rows.length) return notFound('BOM not found');
  return json({ success: true });
}


