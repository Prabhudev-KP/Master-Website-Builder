import {z} from 'zod';
export const CataloguePinSchema=z.strictObject({id:z.string().regex(/^[a-zA-Z0-9-]{1,80}$/),version:z.number().int().min(1).max(100)});
export type CataloguePin=z.infer<typeof CataloguePinSchema>;
