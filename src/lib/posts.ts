import { getCollection, type CollectionEntry } from 'astro:content';
import { categoryById } from '../data/categories';

export type Post = CollectionEntry<'posts'>;

export async function getPublishedPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function countByCategory(posts: Post[]) {
  const counts: Record<string, number> = {};
  let uncategorized = 0;
  for (const p of posts) {
    if (categoryById(p.data.category)) counts[p.data.category] = (counts[p.data.category] ?? 0) + 1;
    else uncategorized++;
  }
  return { counts, uncategorized };
}

export const formatDate = (d: Date, long = false) =>
  d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: long ? 'long' : '2-digit',
    day: long ? 'numeric' : '2-digit',
    timeZone: 'Asia/Seoul',
  });
