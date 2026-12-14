import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// 기존 Jekyll 글(_posts)을 옮기지 않고 그 자리에서 읽는다(데모).
const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: '../../_posts' }),
  schema: z
    .object({
      title: z.string(),
      categories: z.union([z.string(), z.array(z.string())]).optional(),
      subtitle: z.unknown().optional(),
    })
    .passthrough(),
});

export const collections = { posts };
