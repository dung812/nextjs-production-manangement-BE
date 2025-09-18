import { getSql } from '@/lib/db';
import { json, badRequest } from '@/lib/http';
import { BomCreateSchema } from '@/lib/validation';

type SortDir = 'asc'|'desc';

export async function GET(request: Request) {
  // Mirror plural `boms` list endpoint but at singular path `/api/v1/bom`
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
  const sizeParam = url.searchParams.get('pageSize') || url.searchParams.get('size') || '20';
  const size = Math.min(100, Math.max(1, parseInt(sizeParam, 10)));
  const search = (url.searchParams.get('q') ?? url.searchParams.get('search') ?? '').trim();
  const rootProductId = url.searchParams.get('rootProductId');
  const productId = url.searchParams.get('productId');
  const materialId = url.searchParams.get('materialId');
  const sortBy = url.searchParams.get('sortBy') || 'createdDate';
  const sortDir = (url.searchParams.get('sortDir') || 'desc').toLowerCase() as SortDir;

  const sortAliases: Record<string,string> = {
    createdDate: 'created_date',
    lastModifiedDate: 'last_modified_date',
    productPartPath: 'product_part_path',
    quantityOfProd: 'quantity_of_prod',
    quantityOfMaterials: 'quantity_of_materials'
  };
  const normalizedSortBy = sortAliases[sortBy] || 'created_date';
  const allowedSort = new Set(['created_date','last_modified_date','id','product_part_path','quantity_of_prod','quantity_of_materials']);
  const sortColumn = allowedSort.has(normalizedSortBy) ? normalizedSortBy : 'created_date';
  const dir = sortDir === 'asc' ? 'asc' : 'desc';

  const where: string[] = [];
  const params: any[] = [];
  if (search) {
    where.push(`(LOWER(product_part_path) LIKE $${params.length+1} OR LOWER(material_id) LIKE $${params.length+1})`);
    params.push(`%${search.toLowerCase()}%`);
  }
  if (rootProductId) {
    where.push(`root_product_id = $${params.length+1}`);
    params.push(parseInt(rootProductId, 10));
  }
  if (productId) {
    where.push(`product_id = $${params.length+1}`);
    params.push(parseInt(productId, 10));
  }
  if (materialId) {
    where.push(`material_id = $${params.length+1}`);
    params.push(materialId);
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const offset = (page - 1) * size;

  const sql = await getSql();
  const totalRows = await sql(`SELECT COUNT(*)::int AS c FROM boms ${whereSql}`, params as any);
  const total = totalRows[0]?.c ?? 0;

  const data = await sql(
    `SELECT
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
    FROM boms
    ${whereSql}
    ORDER BY ${sortColumn} ${dir}
    LIMIT ${size} OFFSET ${offset}`,
    params as any
  );

  const totalPage = Math.max(1, Math.ceil(total / size));
  const isLastItem = (page * size) >= total || data.length < size;

  const filterConfig = {
    supportedFields: [
      { fieldName: 'rootProductId', displayName: 'Root Product', operator: 'EQ', type: 'NUMBER', alternativeOperators: ['EQ'], suggestionValues: [] },
      { fieldName: 'productId', displayName: 'Child Product', operator: 'EQ', type: 'NUMBER', alternativeOperators: ['EQ'], suggestionValues: [] },
      { fieldName: 'materialId', displayName: 'Material', operator: 'EQ', type: 'STRING', alternativeOperators: ['EQ','LIKE'], suggestionValues: [] },
      { fieldName: 'productPartPath', displayName: 'Part Path', operator: 'LIKE', type: 'STRING', alternativeOperators: ['LIKE'], suggestionValues: [] }
    ],
    supportedSorts: ['createdDate','lastModifiedDate','productPartPath','quantityOfProd','quantityOfMaterials']
  } as const;

  return json({
    results: data,
    pageSize: size,
    sortBy,
    isLastItem,
    totalPage,
    totalElement: total,
    filterConfig
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = BomCreateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest('Invalid body', parsed.error.flatten());
  }
  const v = parsed.data;

  const sql = await getSql();
  try {
    const rows = await sql(
      `INSERT INTO boms (
        created_by, modified_by, root_product_id, product_id, product_part_path,
        quantity_of_prod, material_id, quantity_of_materials, tile_hh, application_date,
        end_date, tk_vat_tu, tkh, parent_id
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14
      ) RETURNING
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
      [
        v.createdBy ?? null,
        v.modifiedBy ?? null,
        v.rootProductId,
        v.productId ?? null,
        v.productPartPath,
        v.quantityOfProd ?? 0,
        v.materialId,
        v.quantityOfMaterials ?? 0,
        v.tileHH ?? null,
        v.applicationDate ?? null,
        v.endDate ?? null,
        v.tkVatTu ?? null,
        v.tkh ?? null,
        v.parentId ?? null
      ]
    );
    return json(rows[0], { status: 201 });
  } catch (e: any) {
    return badRequest('Failed to create BOM', { message: e?.message });
  }
}


