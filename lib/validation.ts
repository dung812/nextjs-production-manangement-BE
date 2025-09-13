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
