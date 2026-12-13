import rss from '@astrojs/rss';
import { posts } from './content';
import { absolute, site } from '../config/site';
import { localizedPath, type Locale } from './i18n';

export async function feed(locale: Locale) {
  return rss({
    title: locale === 'en' ? '0xAlchemist’s Blog' : site.title,
    description:
      locale === 'en'
        ? 'Engineering notes, project write-ups, and personal reflections.'
        : site.description,
    site: absolute(localizedPath('/', locale)),
    trailingSlash: true,
    items: (await posts(locale))
      .filter(({ data }) => !data.draft && !data.example)
      .map(({ data }) => ({
        title: data.title,
        description: data.description,
        pubDate: data.publishedAt,
        link: absolute(localizedPath(`/blog/${data.slug}/`, locale)),
      })),
    customData: `<language>${locale}</language>`,
  });
}
