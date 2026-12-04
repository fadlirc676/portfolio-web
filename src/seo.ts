import { useEffect } from 'react';
import { profilePortrait, safeImageUrl, safeUrl, type Profile, type Project } from './model';

interface Metadata {
  title: string;
  description?: string;
  canonical?: string;
  image?: string;
  imageAlt?: string;
  structured?: object;
  noindex?: boolean;
}

function siteOrigin() {
  return document.querySelector<HTMLMetaElement>('meta[name="portfolio-origin"]')?.content || window.location.origin;
}

function summarize(description: string) {
  const text = description.trim().replace(/\s+/g, ' ');
  const characters = Array.from(text);
  if (characters.length <= 160) return text;
  const prefix = characters.slice(0, 159).join('');
  const wordEnd = prefix.lastIndexOf(' ');
  return (wordEnd >= 120 ? prefix.slice(0, wordEnd) : prefix).trimEnd() + '…';
}

function absoluteImage(origin: string, value: string) {
  const image = safeImageUrl(value);
  return image ? new URL(image, origin).href : '';
}

function profileSchema(origin: string, profile: Profile, image: string) {
  const sameAs = [safeUrl(profile.githubUrl), safeUrl(profile.linkedinUrl)].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: origin + '/',
    primaryImageOfPage: image,
    mainEntity: {
      '@id': origin + '/#owner',
      '@type': 'Person',
      name: profile.name,
      jobTitle: profile.role,
      url: origin + '/',
      description: profile.intro || undefined,
      image: image || undefined,
      sameAs: sameAs.length ? sameAs : undefined,
    },
  };
}

function applyMetadata(page: Metadata) {
  function upsert(tag: 'link' | 'meta', attribute: string, key: string, value: string, content?: string) {
    const existing = document.head.querySelector(`${tag}[${attribute}="${key}"]`);
    if (!content) {
      existing?.remove();
      return;
    }
    const entry = existing ?? document.createElement(tag);
    entry.setAttribute(attribute, key);
    entry.setAttribute(value, content);
    if (!existing) document.head.append(entry);
  }

  const canonical = page.canonical;
  const description = page.description && summarize(page.description);
  document.title = page.title;
  upsert('link', 'rel', 'canonical', 'href', canonical);
  upsert('meta', 'name', 'description', 'content', description);
  upsert('meta', 'name', 'robots', 'content', page.noindex ? 'noindex' : undefined);
  upsert('meta', 'name', 'twitter:card', 'content', canonical ? (page.image ? 'summary_large_image' : 'summary') : undefined);

  for (const [key, content] of Object.entries({
    title: canonical && page.title,
    description: canonical && description,
    type: canonical && 'website',
    locale: canonical && 'id_ID',
    url: canonical,
    image: canonical && page.image,
    'image:alt': canonical && page.image && page.imageAlt,
  })) {
    upsert('meta', 'property', `og:${key}`, 'content', content);
  }

  const existingSchema = document.head.querySelector('#portfolio-structured-data');
  if (page.structured) {
    const schema = existingSchema ?? document.createElement('script');
    schema.id = 'portfolio-structured-data';
    schema.setAttribute('type', 'application/ld+json');
    schema.textContent = JSON.stringify(page.structured);
    if (!existingSchema) document.head.append(schema);
  } else {
    existingSchema?.remove();
  }
}

export function applyAdminMetadata() {
  applyMetadata({ title: 'Admin — Portfolio', noindex: true });
}

export function usePublicMetadata(pathname: string, data?: { profile: Profile; projects: Project[] }) {
  useEffect(() => {
    if (!data) return;
    const origin = siteOrigin();
    const profile = data.profile;
    const path = pathname.replace(/\/+$/, '') || '/';
    const image = absoluteImage(origin, profile.photoUrl);
    const common = { canonical: origin + path, image, imageAlt: profile.name };

    switch (path) {
      case '/': {
        const portrait = absoluteImage(origin, profilePortrait);
        applyMetadata({ ...common, image: portrait, imageAlt: `Foto ${profile.name}`, title: `${profile.name} — ${profile.role}`, description: profile.intro, structured: profileSchema(origin, profile, portrait) });
        return;
      }
      case '/engineering':
        applyMetadata({ ...common, title: `Engineering — ${profile.name}`, description: `Proyek backend dan full-stack ${profile.name}, termasuk perancangan API, database, dan aplikasi web.` });
        return;
      case '/xr-game':
        applyMetadata({ ...common, title: `XR & Game — ${profile.name}`, description: `Proyek XR dan game ${profile.name}, dari permainan edukasi hingga simulasi AR, VR, dan mixed reality.` });
        return;
      case '/experience':
        applyMetadata({ ...common, title: `Experience — ${profile.name}`, description: `Riwayat kerja, pengalaman, dan kontak ${profile.name}, ${profile.role}.` });
        return;
    }

    const project = data.projects.find(entry => path === `/projects/${entry.id}`);
    if (project) {
      const cover = absoluteImage(origin, project.imageUrl);
      applyMetadata({
        ...common,
        title: `${project.title} — ${profile.name}`,
        description: project.summary,
        image: cover || image,
        imageAlt: cover ? `Screenshot ${project.title}` : profile.name,
      });
    } else {
      const heading = /^\/projects\/[^/]+$/.test(path) ? 'Proyek tidak ditemukan' : 'Halaman tidak ditemukan';
      applyMetadata({ title: `${heading} — Portfolio`, noindex: true });
    }
  }, [pathname, data]);
}
