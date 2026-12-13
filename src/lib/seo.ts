import { absolute, site, type SearchVerification } from '../config/site';
import type { SocialImage } from './social-card';
import { localizedPath, type Locale } from './i18n';

export function searchVerificationTags(config: SearchVerification) {
  return [
    { name: 'google-site-verification', content: config.google?.trim() ?? '' },
    { name: 'msvalidate.01', content: config.bing?.trim() ?? '' },
  ].filter((tag) => tag.content !== '');
}

export function breadcrumbs(
  items: { name: string; path: string }[],
  locale: Locale = 'zh-CN',
) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { name: locale === 'en' ? 'Home' : '首页', path: '/' },
      ...items,
    ].map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absolute(localizedPath(item.path, locale)),
    })),
  };
}
export function articleSchema(
  data: {
    title: string;
    description: string;
    slug: string;
    publishedAt: Date;
    updatedAt?: Date;
    cover?: string;
    canonical?: string;
  },
  image: SocialImage,
  locale: Locale = 'zh-CN',
) {
  return {
    '@type': 'BlogPosting',
    headline: data.title,
    description: data.description,
    datePublished: data.publishedAt.toISOString(),
    dateModified: (data.updatedAt ?? data.publishedAt).toISOString(),
    author: {
      '@type': 'Person',
      name: site.author,
      '@id': absolute('/about/#author'),
      url: absolute('/about/'),
    },
    mainEntityOfPage:
      data.canonical ?? absolute(localizedPath(`/blog/${data.slug}/`, locale)),
    image: absolute(image.src),
    inLanguage: locale,
  };
}
