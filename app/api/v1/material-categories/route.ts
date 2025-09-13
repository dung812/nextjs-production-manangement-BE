import { getSql } from '@/lib/db';
import { json, badRequest } from '@/lib/http';
import { MaterialCategoryCreateSchema } from '@/lib/validation';

type SortDir = 'asc'|'desc';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
  const sizeParam = url.searchParams.get('pageSize') || url.searchParams.get('size') || '20';
  const size = Math.min(100, Math.max(1, parseInt(sizeParam, 10)));
  const search = (url.searchParams.get('q') ?? url.searchParams.get('search') ?? '').trim();
  const type = url.searchParams.get('type') || '';
  const isActiveParam = url.searchParams.get('isActive');
  const sortBy = url.searchParams.get('sortBy') || 'createdDate';
  const sortDir = (url.searchParams.get('sortDir') || 'desc').toLowerCase() as SortDir;

  const sortAliases: Record<string,string> = {
    createdDate: 'created_date',
    lastModifiedDate: 'last_modified_date',
    name: 'name',
    code: 'code'
  };
  const normalizedSortBy = sortAliases[sortBy] || 'created_date';
  const allowedSort = new Set(['created_date','last_modified_date','name','code','id']);
  const sortColumn = allowedSort.has(normalizedSortBy) ? normalizedSortBy : 'created_date';
  const dir = sortDir === 'asc' ? 'asc' : 'desc';

  const where: string[] = [];
  const params: any[] = [];
  if (search) {
    where.push(`(LOWER(name) LIKE $${params.length+1} OR LOWER(code) LIKE $${params.length+1} OR LOWER(detail_name) LIKE $${params.length+1})`);
    params.push(`%${search.toLowerCase()}%`);
  }
  if (type) {
    where.push(`type = $${params.length+1}`);
    params.push(type);
  }
  if (isActiveParam !== null && isActiveParam !== undefined) {
    where.push(`is_active = $${params.length+1}`);
    params.push(isActiveParam === 'true');
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const offset = (page - 1) * size;

  const sql = await getSql();
  const totalRows = await sql(`SELECT COUNT(*)::int AS c FROM material_categories ${whereSql}`, params as any);
  const total = totalRows[0]?.c ?? 0;

  const data = await sql(
    `SELECT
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
    FROM material_categories
    ${whereSql}
    ORDER BY ${sortColumn} ${dir}
    LIMIT ${size} OFFSET ${offset}`,
    params as any
  );

  const totalPage = Math.max(1, Math.ceil(total / size));
  const isLastItem = (page * size) >= total || data.length < size;

  const filterConfig = {
    supportedFields: [
      { fieldName: 'name', displayName: 'Material Category Name', operator: 'LIKE', type: 'STRING', alternativeOperators: ['EQ','LIKE'], suggestionValues: [] },
      { fieldName: 'code', displayName: 'Material Category Code', operator: 'LIKE', type: 'STRING', alternativeOperators: ['EQ','LIKE'], suggestionValues: [] },
      { fieldName: 'detailName', displayName: 'Detail Name', operator: 'LIKE', type: 'STRING', alternativeOperators: ['EQ','LIKE'], suggestionValues: [] },
      { fieldName: 'type', displayName: 'Material Type', operator: 'EQ', type: 'STRING', alternativeOperators: ['EQ'], suggestionValues: [
        { identifyValue: 'raw_material', displayValue: 'Raw Material' },
        { identifyValue: 'auxiliary_material', displayValue: 'Auxiliary Material' },
        { identifyValue: 'packaging_material', displayValue: 'Packaging Material' }
      ] },
      { fieldName: 'isActive', displayName: 'Active Status', operator: 'EQ', type: 'BOOLEAN', alternativeOperators: ['EQ'], suggestionValues: [
        { identifyValue: 'true', displayValue: 'Active' },
        { identifyValue: 'false', displayValue: 'Inactive' }
      ] }
    ],
    supportedSorts: ['createdDate','lastModifiedDate','name','code']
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
  const parsed = MaterialCategoryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest('Invalid body', parsed.error.flatten());
  }
  const v = parsed.data;

  const sql = await getSql();
  try {
    const rows = await sql(
      `INSERT INTO material_categories (
        created_by, modified_by, code, name, detail_name, description, specifications, safety_stock_number, unit, type, is_active
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11
      ) RETURNING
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
      [
        v.createdBy ?? null,
        v.modifiedBy ?? null,
        v.code,
        v.name,
        v.detailName,
        v.description ?? null,
        v.specifications ?? null,
        v.safetyStockNumber ?? 0,
        v.unit ?? 'kg',
        v.type ?? 'raw_material',
        v.isActive ?? true
      ]
    );
    return json(rows[0], { status: 201 });
  } catch (e: any) {
    return badRequest('Failed to create material category', { message: e?.message });
  }
}


