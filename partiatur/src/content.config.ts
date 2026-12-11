import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishDate: z.date(),
    author: z.string().default('Tim Redaksi Partiatur'),
    coverImage: z.string().optional(),
    tags: z.array(z.string()).default([]),
    relatedPartitur: z.array(z.string()).default([]),
  }),
});

export const collections = { blog };
