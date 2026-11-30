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

/** '1.10'이 '1.2'보다 뒤에 오도록 단위 번호를 숫자 배열로 비교한다 */
const unitKey = (u?: string) => (u ? u.split('.').map((n) => Number(n) || 0) : [Infinity]);
export function compareUnits(a: Post, b: Post) {
  const ka = unitKey(a.data.unit);
  const kb = unitKey(b.data.unit);
  for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
    const d = (ka[i] ?? -1) - (kb[i] ?? -1);
    if (d) return d;
  }
  return (a.data.order ?? 1e9) - (b.data.order ?? 1e9) || a.data.date.valueOf() - b.data.date.valueOf();
}

/** 목차별로 묶는다. 목차가 없는 글은 마지막 '기타'로 */
export function groupByChapter(posts: Post[]) {
  const sorted = [...posts].sort(compareUnits);
  const groups: { chapter: string; posts: Post[] }[] = [];
  for (const p of sorted) {
    const ch = p.data.chapter ?? '';
    let g = groups.find((x) => x.chapter === ch);
    if (!g) groups.push((g = { chapter: ch, posts: [] }));
    g.posts.push(p);
  }
  return groups.sort((a, b) => (a.chapter === '' ? 1 : 0) - (b.chapter === '' ? 1 : 0));
}
