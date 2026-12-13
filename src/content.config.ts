import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const poradna = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/poradna' }),
  schema: z.object({
    title: z.string(),
    seoTitle: z.string().optional(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    category: z.enum(['wifi', 'rychlost', 'vyber', 'tv', 'internet', '5g']).default('vyber'),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    imageCredit: z.string().optional(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).optional(),
  }).refine((d) => !d.image || !!d.imageAlt, { message: 'imageAlt is required when image is set' }),
});
const recenze = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/recenze' }),
  schema: z.object({
    provider: z.string(),
    title: z.string(),
    seoTitle: z.string().optional(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    verdict: z.string(),
    forWho: z.array(z.string()),
    notForWho: z.array(z.string()),
    pros: z.array(z.string()),
    cons: z.array(z.string()),
    image: z.string(),
    imageAlt: z.string(),
    imageCredit: z.string().optional(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
  }),
});
export const collections = { poradna, recenze };
