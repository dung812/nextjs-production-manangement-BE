import { z } from 'zod';

export const ProductTypeEnum = z.enum(['finished','semi_finished','raw_material']);
export const ProductCreateSchema = z.object({
  createdBy: z.string().nullable().optional(),
  modifiedBy: z.string().nullable().optional(),
  code: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  categoryId: z.number().int().nonnegative().default(0),
  productType: ProductTypeEnum.default('finished'),
  specifications: z.string().nullable().optional(),
  standardTime: z.number().int().nonnegative().default(0),
  unit: z.string().default('pcs'),
  isActive: z.boolean().default(true)
});

export const ProductUpdateSchema = ProductCreateSchema.partial();

// Material Category
export const MaterialCategoryTypeEnum = z.enum(['raw_material','auxiliary_material','packaging_material']);
export const MaterialCategoryCreateSchema = z.object({
  createdBy: z.string().nullable().optional(),
  modifiedBy: z.string().nullable().optional(),
  code: z.string().min(1),
  name: z.string().min(1),
  detailName: z.string().min(1),
  description: z.string().nullable().optional(),
  specifications: z.string().nullable().optional(),
  safetyStockNumber: z.number().int().nonnegative().default(0),
  unit: z.string().default('kg'),
  type: MaterialCategoryTypeEnum.default('raw_material'),
  isActive: z.boolean().default(true)
});
export const MaterialCategoryUpdateSchema = MaterialCategoryCreateSchema.partial();

// Product Category
export const ProductCategoryTypeEnum = z.enum(['electronics','mechanical','chemical','textile','food','automotive','construction','medical','packaging','other']);
export const ProductCategoryCreateSchema = z.object({
  createdBy: z.string().nullable().optional(),
  modifiedBy: z.string().nullable().optional(),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  type: ProductCategoryTypeEnum.default('other')
});
export const ProductCategoryUpdateSchema = ProductCategoryCreateSchema.partial();

// BOM
export const BomCreateSchema = z.object({
  createdBy: z.string().nullable().optional(),
  modifiedBy: z.string().nullable().optional(),
  rootProductId: z.number().int().positive(),
  productId: z.number().int().positive().nullable().optional(),
  productPartPath: z.string().min(1),
  quantityOfProd: z.number().int().nonnegative().default(0),
  materialId: z.string().min(1),
  quantityOfMaterials: z.number().int().nonnegative().default(0),
  tileHH: z.string().nullable().optional(),
  applicationDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  tkVatTu: z.string().nullable().optional(),
  tkh: z.string().nullable().optional(),
  parentId: z.number().int().positive().nullable().optional()
});
export const BomUpdateSchema = BomCreateSchema.partial();
