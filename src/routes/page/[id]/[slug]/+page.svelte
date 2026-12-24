<script lang="ts">
  import type { PageData } from './$types';
  import { clip } from '$lib/format';
  import { absoluteUrl } from '$lib/seo';
  import Seo from '$components/common/Seo.svelte';
  import PopularTags from '$components/common/PopularTags.svelte';
  import SocialFollowCard from '$components/sidebar/SocialFollowCard.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';

  export let data: PageData;

  const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

  /** The opening paragraphs as plain text, without the "Terakhir diperbarui" line many pages start with. */
  function summary(html: string): string {
    let text = '';
    for (const [, inner] of html.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi)) {
      const line = inner
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<[^>]+>/g, '')
        .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name])
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^terakhir diperbarui:?\s*\d{1,2} \S+ \d{4}\W*/i, '');
      if (line) text = `${text} ${line}`.trim();
      if (text.length >= 120) break;
    }
    return clip(text, 158);
  }

  $: entry = data.page;
  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: path = `/page/${entry.id}/${entry.slug}`;
  $: trail = [{ name: entry.name, path }];
  $: description = summary(entry.description ?? '') || `${entry.name} ${siteName}.`;
  $: webPage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: entry.name,
    description,
    url: absoluteUrl(path),
    inLanguage: 'id-ID',
  };
</script>

<Seo title={entry.name} withSiteName={!entry.name.includes(siteName)} {description} {path} {trail} jsonLd={[webPage]} />

<div class="page-shell container-xl">
  <PageHeader title={entry.name} {trail} />

  <div class="page-grid">
    <div class="article-body">{@html entry.description ?? ''}</div>

    <aside class="page-aside page-aside--sticky" aria-label="Media sosial dan topik populer">
      <SocialFollowCard socials={data.socials ?? []} {siteName} />
      <PopularTags tags={data.popularTags} />
    </aside>
  </div>
</div>

<style>
  .article-body { max-width: 70ch; font-size: 1.0625rem; line-height: 1.7; overflow-wrap: anywhere; }
  .article-body > :global(:first-child) { margin-top: 0; }
  .article-body :global(h2) { margin: 2.25rem 0 0.75rem; font-size: 1.375rem; font-weight: 800; letter-spacing: -0.02em; line-height: 1.25; }
  .article-body :global(h3) { margin: 1.75rem 0 0.5rem; font-size: 1.125rem; font-weight: 800; line-height: 1.3; }
  .article-body :global(a) { text-decoration: underline; text-underline-offset: 0.15em; }
  .article-body :global(img) { max-width: 100%; height: auto; border-radius: 12px; }
  .article-body :global(table) { display: block; max-width: 100%; overflow-x: auto; }
</style>
