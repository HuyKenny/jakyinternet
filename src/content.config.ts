import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const poradna = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/poradna' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    imageCredit: z.string().optional(),
  }),
});
export const collections = { poradna };
