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
