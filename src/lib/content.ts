import { getCollection, type CollectionEntry } from 'astro:content';
import {
  isVisible,
  topicGroups,
  type PostData,
  type ProjectData,
} from './schemas';
import { site } from '../config/site';
import { localizedPath, type Locale } from './i18n';
export { topicGroups } from './schemas';

export type Post =
  CollectionEntry<'posts'> | (CollectionEntry<'postsEn'> & { data: PostData });
export type Project =
  | CollectionEntry<'projects'>
  | (CollectionEntry<'projectsEn'> & { data: ProjectData });

export async function posts(locale: Locale = 'zh-CN'): Promise<Post[]> {
  const original = (
    await getCollection('posts', ({ data }) =>
      isVisible(data, import.meta.env.DEV),
    )
  ).sort(
    (a, b) =>
      b.data.publishedAt.getTime() - a.data.publishedAt.getTime() ||
      a.data.slug.localeCompare(b.data.slug),
  );
  if (locale === 'zh-CN') return original;
  const translations = new Map(
    (await getCollection('postsEn')).map((entry) => [entry.data.slug, entry]),
  );
  return original.flatMap((entry) => {
    const translation = translations.get(entry.data.slug);
    return translation
      ? [
          {
            ...translation,
            data: { ...entry.data, ...translation.data, canonical: undefined },
          },
        ]
      : [];
  });
}
export async function projects(locale: Locale = 'zh-CN'): Promise<Project[]> {
  const original = await getCollection('projects', ({ data }) =>
    isVisible(data, import.meta.env.DEV),
  );
  if (locale === 'zh-CN') return original;
  const translations = new Map(
    (await getCollection('projectsEn')).map((entry) => [
      entry.data.slug,
      entry,
    ]),
  );
  return original.flatMap((entry) => {
    const translation = translations.get(entry.data.slug);
    return translation
      ? [{ ...translation, data: { ...entry.data, ...translation.data } }]
      : [];
  });
}
export const dateLabel = (date: Date, locale: Locale = 'zh-CN') =>
  new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Shanghai',
  }).format(date);
export const readingMinutes = (body = '') =>
  Math.max(
    1,
    Math.ceil(
      (body.match(/[\u3400-\u9fff]/g)?.length ?? 0) / 350 +
        (body.match(/[a-zA-Z0-9]+/g)?.length ?? 0) / 200,
    ),
  );

export const yearLabel = (date: Date) =>
  new Intl.DateTimeFormat('en', {
    year: 'numeric',
    timeZone: 'Asia/Shanghai',
  }).format(date);

export async function alternatePath(path: string, locale: Locale) {
  if (locale === 'en') return localizedPath(path, 'zh-CN');
  const parts = decodeURIComponent(path).split('/').filter(Boolean);
  if (parts[0] === 'blog' && parts[1] === 'page') {
    if ((Number(parts[2]) - 1) * site.pageSize >= (await posts('en')).length)
      return undefined;
  } else if (parts[0] === 'blog' && parts[1]) {
    if (!(await posts('en')).some((post) => post.data.slug === parts[1]))
      return undefined;
  } else if (parts[0] === 'projects' && parts[1]) {
    if (
      !(await projects('en')).some((project) => project.data.slug === parts[1])
    )
      return undefined;
  } else if ((parts[0] === 'categories' || parts[0] === 'tags') && parts[1]) {
    const en = topicGroups(
      await posts('en'),
      parts[0] === 'tags' ? 'tags' : 'category',
    );
    if (!en.some((group) => decodeURIComponent(group.slug) === parts[1]))
      return undefined;
  }
  return localizedPath(path, 'en');
}

export function linkedProjects(post: Post, all: Project[]) {
  return all.filter(
    (project) =>
      post.data.relatedRepos.some(
        (repo) =>
          repo.toLowerCase() === project.data.repoFullName?.toLowerCase(),
      ) || project.data.relatedPosts.includes(post.data.slug),
  );
}
export function linkedPosts(project: Project, all: Post[]) {
  return all.filter(
    (post) =>
      project.data.relatedPosts.includes(post.data.slug) ||
      post.data.relatedRepos.some(
        (repo) =>
          repo.toLowerCase() === project.data.repoFullName?.toLowerCase(),
      ),
  );
}
