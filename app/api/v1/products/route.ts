import { getSql } from '@/lib/db';
import { ProductCreateSchema } from '@/lib/validation';
import { json, badRequest } from '@/lib/http';

type SortDir = 'asc'|'desc';

export async function GET(request: Request) {
  const url = new URL(request.url);
  // support both q/pageSize and search/size param names
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
  const pageSizeParam = url.searchParams.get('pageSize') || url.searchParams.get('size') || '10';
  const pageSize = Math.min(100, Math.max(1, parseInt(pageSizeParam, 10)));
  const q = (url.searchParams.get('q') ?? url.searchParams.get('search') ?? '').trim();
  const productType = url.searchParams.get('productType') || '';
  const isActiveParam = url.searchParams.get('isActive');
  const sortBy = url.searchParams.get('sortBy') || 'id';
  const sortDir = (url.searchParams.get('sortDir') || 'asc').toLowerCase() as SortDir;

  // map common camelCase aliases to snake_case columns
  const sortAliases: Record<string,string> = {
    createdDate: 'created_date',
    lastModifiedDate: 'last_modified_date',
    createdBy: 'created_by',
    modifiedBy: 'modified_by',
    categoryId: 'category_id',
    productType: 'product_type',
    standardTime: 'standard_time',
    isActive: 'is_active'
  };
  const normalizedSortBy = sortAliases[sortBy] || sortBy;
  const allowedSort = new Set(['id','created_date','last_modified_date','created_by','modified_by','code','name','category_id','product_type','standard_time','unit','is_active']);
  const sortColumn = allowedSort.has(normalizedSortBy) ? normalizedSortBy : 'id';
  const dir = sortDir === 'desc' ? 'desc' : 'asc';

  const where: string[] = [];
  const params: any[] = [];
  if (q) {
    where.push("(code ILIKE $" + (params.length+1) + " OR name ILIKE $" + (params.length+1) + ")");
    params.push(`%${q}%`);
  }
  if (productType) {
    where.push("product_type = $" + (params.length+1) + "::product_type");
    params.push(productType);
  }
  if (isActiveParam !== null && isActiveParam !== undefined) {
    where.push("is_active = $" + (params.length+1));
    params.push(isActiveParam === 'true');
  }
  const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
  const offset = (page - 1) * pageSize;

  const sql = await getSql();
  const totalRows = await sql(`SELECT COUNT(*)::int AS c FROM products ${whereSql}`, params as any);
  const total = totalRows[0].c as number;

  const data = await sql(
    `SELECT
       id,
       created_date AS "createdDate",
       last_modified_date AS "lastModifiedDate",
       created_by AS "createdBy",
       modified_by AS "modifiedBy",
       code,
       name,
       description,
       category_id AS "categoryId",
       product_type AS "productType",
       specifications,
       standard_time AS "standardTime",
       unit,
       is_active AS "isActive"
     FROM products
     ${whereSql}
     ORDER BY ${sortColumn} ${dir}
     LIMIT ${pageSize} OFFSET ${offset}`, params as any
  );

  const totalPage = Math.max(1, Math.ceil(total / pageSize));
  const isLastItem = (page * pageSize) >= total || data.length < pageSize;

  const filterConfig = {
    supportedFields: [
      { fieldName: 'createdDate', displayName: 'Created Date', operator: 'EQ', type: 'DATE', alternativeOperators: ['EQ'], suggestionValues: [] },
      { fieldName: 'lastModifiedDate', displayName: 'Last Modified Date', operator: 'EQ', type: 'DATE', alternativeOperators: ['EQ'], suggestionValues: [] },
      { fieldName: 'code', displayName: 'Code', operator: 'EQ', type: 'STRING', alternativeOperators: ['EQ'], suggestionValues: [] },
      { fieldName: 'name', displayName: 'Name', operator: 'EQ', type: 'STRING', alternativeOperators: ['EQ'], suggestionValues: [] },
      { fieldName: 'categoryId', displayName: 'Category', operator: 'EQ', type: 'NUMBER', alternativeOperators: ['EQ'], suggestionValues: [] },
      { fieldName: 'productType', displayName: 'Product Type', operator: 'EQ', type: 'STRING', alternativeOperators: ['EQ'], suggestionValues: [
        { identifyValue: 'finished', displayValue: 'finished' },
        { identifyValue: 'semi_finished', displayValue: 'semi_finished' },
        { identifyValue: 'raw_material', displayValue: 'raw_material' }
      ] },
      { fieldName: 'unit', displayName: 'Unit', operator: 'EQ', type: 'STRING', alternativeOperators: ['EQ'], suggestionValues: [] },
      { fieldName: 'isActive', displayName: 'Active', operator: 'EQ', type: 'BOOLEAN', alternativeOperators: ['EQ'], suggestionValues: [
        { identifyValue: 'true', displayValue: 'true' },
        { identifyValue: 'false', displayValue: 'false' }
      ] }
    ],
    supportedSorts: ['id','createdDate','lastModifiedDate','name','code','categoryId','productType','standardTime','unit','isActive']
  } as const;

  return json({
    results: data,
    pageSize,
    sortBy,
    isLastItem,
    totalPage,
    totalElement: total,
    filterConfig
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = ProductCreateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest('Invalid body', parsed.error.flatten());
  }
  const v = parsed.data;

  const sql = await getSql();
  try {
    const rows = await sql(
      `INSERT INTO products (created_by, modified_by, code, name, description, category_id, product_type, specifications, standard_time, unit, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7::product_type,$8,$9,$10,$11)
       RETURNING id, created_date, last_modified_date, created_by, modified_by, code, name, description, category_id, product_type, specifications, standard_time, unit, is_active`,
       [v.createdBy ?? null, v.modifiedBy ?? null, v.code, v.name, v.description ?? null, v.categoryId ?? 0, v.productType ?? 'finished', v.specifications ?? null, v.standardTime ?? 0, v.unit ?? 'pcs', v.isActive ?? true]
    );
    return json(rows[0], { status: 201 });
  } catch (e: any) {
    // Unique violation on code etc.
    return badRequest('Failed to create product', { message: e?.message });
  }
}
