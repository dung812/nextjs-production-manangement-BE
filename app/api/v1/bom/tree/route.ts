import { getSql } from '@/lib/db';
import { json } from '@/lib/http';

type BomRow = {
  id: number;
  rootProductId: number;
  productId: number | null;
  materialId: string;
  quantityOfMaterials: number;
  productPartPath: string;
  parentId: number | null;
};

type BomTreeNode = {
  id: number;
  rootProductId: number;
  productId: number | null;
  materialId: string;
  quantityOfMaterials: number;
  productPartPath: string;
  children: BomTreeNode[];
};

export async function GET() {
  // Build full hierarchical trees for all roots
  const sql = await getSql();
  const rows = await sql`
    SELECT
      id,
      root_product_id AS "rootProductId",
      product_id AS "productId",
      material_id AS "materialId",
      quantity_of_materials AS "quantityOfMaterials",
      product_part_path AS "productPartPath",
      parent_id AS "parentId"
    FROM boms
    WHERE deleted_at IS NULL OR deleted_at IS NULL
  ` as any;

  const byId = new Map<number, BomTreeNode>();
  const roots: BomTreeNode[] = [];

  for (const r of rows as any as BomRow[]) {
    byId.set(r.id, {
      id: r.id,
      rootProductId: r.rootProductId,
      productId: r.productId,
      materialId: r.materialId,
      quantityOfMaterials: r.quantityOfMaterials,
      productPartPath: r.productPartPath,
      children: []
    });
  }

  for (const r of rows as any as BomRow[]) {
    const node = byId.get(r.id)!;
    if (r.parentId && byId.has(r.parentId)) {
      byId.get(r.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return json(roots);
}


