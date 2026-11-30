import data from './categories.json';

export type Group = { id: string; name: string; description?: string };
export type Category = { id: string; group: string; name: string; description?: string };

export const groups: Group[] = data.groups ?? [];
export const categories: Category[] = data.categories ?? [];

export const categoryById = (id?: string) => categories.find((c) => c.id === id);
export const groupById = (id?: string) => groups.find((g) => g.id === id);
export const categoriesOf = (groupId: string) => categories.filter((c) => c.group === groupId);

/** 그룹 순서대로 색상 슬롯을 돌려쓴다 */
export const groupColorIndex = (groupId?: string) => {
  const i = groups.findIndex((g) => g.id === groupId);
  return i < 0 ? 0 : (i % 6) + 1;
};
