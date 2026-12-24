<script lang="ts">
  /**
   * One page's head tags: title, description, robots, canonical, Open Graph,
   * X card and structured data. Every public page renders this, so a tag that
   * is missing somewhere is missing everywhere and gets noticed.
   *
   * What belongs to one page only (preloads, article:* times, a theme colour of
   * its own) stays in that page's <svelte:head>.
   */
  import { page } from '$app/stores';
  import { isAnimePath } from '$lib/route-policy';
  import { absoluteUrl, buildBreadcrumb, buildPageTitle, jsonLdScript, type Crumb } from '$lib/seo';

  interface ShareImage {
    url: string;
    width?: number | null;
    height?: number | null;
    alt?: string | null;
  }

  /** The page's own name. The site name is appended to it. */
  export let title: string;
  /** False when `title` is already written in full (home, an article). */
  export let withSiteName = true;
  /** og:title and twitter:title, where they should read differently from the title. */
  export let shareTitle: string | null = null;
  export let description = '';
  /** Canonical path or absolute URL; null leaves canonical and og:url out (an error page has neither). */
  export let path: string | null;
  export let robots = 'index, follow';
  export let type = 'website';
  /** The share image; without one the page gets the default from Site Settings. */
  export let image: string | ShareImage | null = null;
  export let card: 'summary' | 'summary_large_image' = 'summary_large_image';
  export let prev: string | null = null;
  export let next: string | null = null;
  /** What follows Beranda, current page last. Pass the same array to Breadcrumbs. */
  export let trail: Crumb[] = [];
  export let jsonLd: unknown[] = [];

  $: siteName = $page.data.settings?.site_name ?? 'Mokultur';
  $: fullTitle = withSiteName ? buildPageTitle(title, siteName) : title;
  $: socialTitle = shareTitle ?? fullTitle;
  $: url = path === null ? null : absoluteUrl(path);
  $: share = pickImage(image, $page.data.settings?.og_image);

  // The layout already writes robots for a noindex site and for /anime*. A second tag would contradict it.
  $: siteRobots = Boolean($page.data.site?.noindex) || isAnimePath($page.url.pathname);

  function pickImage(own: string | ShareImage | null, fallback: string | null | undefined): ShareImage | null {
    const chosen = typeof own === 'string' ? { url: own } : own;
    if (chosen?.url) return { ...chosen, url: absoluteUrl(chosen.url) };
    return fallback ? { url: absoluteUrl(fallback) } : null;
  }
</script>

<svelte:head>
  <title>{fullTitle}</title>
  {#if description}<meta name="description" content={description} />{/if}
  {#if !siteRobots}<meta name="robots" content={robots} />{/if}
  {#if url}<link rel="canonical" href={url} />{/if}
  {#if prev}<link rel="prev" href={absoluteUrl(prev)} />{/if}
  {#if next}<link rel="next" href={absoluteUrl(next)} />{/if}

  <meta property="og:type" content={type} />
  <meta property="og:title" content={socialTitle} />
  {#if description}<meta property="og:description" content={description} />{/if}
  {#if url}<meta property="og:url" content={url} />{/if}
  {#if share}
    <meta property="og:image" content={share.url} />
    {#if share.width && share.height}
      <meta property="og:image:width" content={String(share.width)} />
      <meta property="og:image:height" content={String(share.height)} />
    {/if}
    <meta property="og:image:alt" content={share.alt || socialTitle} />
  {/if}

  <meta name="twitter:card" content={share ? card : 'summary'} />
  <meta name="twitter:title" content={socialTitle} />
  {#if description}<meta name="twitter:description" content={description} />{/if}
  {#if share}<meta name="twitter:image" content={share.url} />{/if}

  {#if trail.length}{@html jsonLdScript(buildBreadcrumb(trail))}{/if}
  {#each jsonLd as block, i (i)}{@html jsonLdScript(block)}{/each}
</svelte:head>
