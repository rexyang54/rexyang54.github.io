import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(''),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    // 카테고리는 관리자 화면에서 바뀔 수 있으므로 문자열로 받고, 없는 ID는 '미분류'로 처리한다
    category: z.string().default(''),
    // 카테고리 안의 목차 이름과 단위 번호. 예: chapter '부동소수점 표현', unit '1.1'
    chapter: z.string().optional(),
    unit: z.string().optional(),
    order: z.number().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
