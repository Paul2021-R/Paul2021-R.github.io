import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'> & {
  date: string; // YYYY-MM-DD
  category: string;
  slug: string;
  url: string; // Jekyll과 같은 글 주소(디코드된 형태)
};

// Jekyll 규칙: /{카테고리 소문자}/{연}/{월}/{일}/{파일명에서 날짜를 뺀 것, 공백은 -}.html
export async function getPosts(): Promise<Post[]> {
  const all = await getCollection('posts');
  return all
    .map((e) => {
      const file = (e.filePath ?? e.id).split('/').pop()!.replace(/\.md$/, '');
      const m = file.match(/^(\d{4})-(\d{2})-(\d{2})-(.+)$/);
      if (!m) throw new Error(`글 파일명에 날짜가 없다: ${file}`);
      const [, y, mo, d, rest] = m;
      const cat = Array.isArray(e.data.categories) ? e.data.categories[0] : e.data.categories ?? '';
      const slug = rest.replace(/\s+/g, '-');
      const category = cat.toLowerCase();
      return { ...e, date: `${y}-${mo}-${d}`, category: cat, slug, url: `/${category}/${y}/${mo}/${d}/${slug}.html` } as Post;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
