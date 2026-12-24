<script lang="ts">
  import type { PageData } from './$types';
  import Seo from '$components/common/Seo.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import LatestList from '$components/home/LatestList.svelte';
  import Pagination from '$components/common/Pagination.svelte';
  import AdBanner from '$components/common/AdBanner.svelte';
  import SocialFollowCard from '$components/sidebar/SocialFollowCard.svelte';
  import GoogleNewsFollow from '$components/sidebar/GoogleNewsFollow.svelte';
  import NewsletterSignup from '$components/sidebar/NewsletterSignup.svelte';
  import ContactCard from '$components/sidebar/ContactCard.svelte';
  import MediaPartnerCard from '$components/sidebar/MediaPartnerCard.svelte';
  import { absoluteUrl, articleItemList } from '$lib/seo';

  export let data: PageData;

  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: categories = data.categories ?? [];
  $: activeCategory = categories.find((c) => c.slug === data.category) ?? null;
  $: heading = activeCategory ? `Semua Artikel ${activeCategory.name}` : data.reviewOnly ? 'Semua Review' : 'Semua Artikel';
  $: title = `${heading}${data.page > 1 ? ` · Halaman ${data.page}` : ''}`;
  $: summary = activeCategory
    ? `Semua artikel ${activeCategory.name} di ${siteName}, dari yang terbaru.`
    : data.reviewOnly
      ? `Semua review di ${siteName}, dari yang terbaru.`
      : `Semua artikel ${siteName}: berita, review, event, dan budaya pop Jepang, dari yang terbaru.`;
  $: description = data.page > 1 ? `${summary} Halaman ${data.page} dari ${data.meta.totalPages}.` : summary;

  // Reactive, so the links follow a filter change without a full page load.
  $: link = (changes: { category?: string | null; reviewOnly?: boolean; page?: number }): string => {
    const category = changes.category !== undefined ? changes.category : data.category || null;
    const reviewOnly = changes.reviewOnly !== undefined ? changes.reviewOnly : data.reviewOnly;
    const page = changes.page ?? 1;
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (reviewOnly) params.set('reviewOnly', 'true');
    if (page > 1) params.set('page', String(page));
    return `/index-article${params.size ? `?${params}` : ''}`;
  };
  $: buildUrl = (page: number) => link({ page });
  $: path = buildUrl(data.page);
  $: filter = activeCategory ? activeCategory.name : data.reviewOnly ? 'Review' : null;
  $: trail = [{ name: 'Semua Artikel', path: '/index-article' }, ...(filter ? [{ name: filter, path: link({}) }] : [])];
</script>

<Seo
  {title}
  {description}
  {path}
  robots={data.indexable ? 'index, follow' : 'noindex, follow'}
  prev={data.indexable && data.page > 1 ? buildUrl(data.page - 1) : null}
  next={data.indexable && data.page < data.meta.totalPages ? buildUrl(data.page + 1) : null}
  {trail}
  jsonLd={[{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: absoluteUrl(path), mainEntity: articleItemList(data.articles) }]}
/>

<div class="page-shell container-xl">
  <PageHeader title={heading} {trail}>
    <svelte:fragment slot="meta">
      <span>{data.meta.total.toLocaleString('id-ID')} artikel</span>
      <span>Dari yang terbaru</span>
    </svelte:fragment>

    <form slot="tools" class="find-box" role="search" action="/search" method="GET">
      <label class="visually-hidden" for="ix-find-q">Cari artikel</label>
      <i class="bi bi-search" aria-hidden="true"></i>
      <input id="ix-find-q" name="q" type="search" placeholder="Cari artikel, topik, atau penulis…" autocomplete="off" minlength="2" required enterkeyhint="search" />
      <button type="submit" aria-label="Cari"><i class="bi bi-arrow-right" aria-hidden="true"></i></button>
    </form>

    <nav aria-label="Saring kategori">
      <ul class="chip-row">
        <li><a href={link({ category: null, reviewOnly: false })} class:is-active={!data.category && !data.reviewOnly} aria-current={!data.category && !data.reviewOnly ? 'true' : undefined}>Semua</a></li>
        {#if data.reviewOnly}<li><a href={link({ reviewOnly: false })} class="is-active" aria-label="Hanya review, hapus filter">Hanya review <i class="bi bi-x" aria-hidden="true"></i></a></li>{/if}
        {#each categories as c (c.slug)}
          <li><a href={link({ category: c.slug, reviewOnly: false })} class:is-active={data.category === c.slug} aria-current={data.category === c.slug ? 'true' : undefined}>{c.name}</a></li>
        {/each}
      </ul>
    </nav>
  </PageHeader>

  <div class="page-grid">
    <section aria-label="Daftar artikel">
      {#if data.failed}
        <div class="empty-state" role="alert">
          <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
          <h2>Daftar artikel belum bisa dimuat</h2>
          <p>Coba muat ulang halaman ini sebentar lagi.</p>
        </div>
      {:else if data.articles.length}
        <LatestList articles={data.articles} showCategory={!activeCategory} heading="h2" />
        {#if data.meta.totalPages > 1}
          <div class="page-pager"><Pagination currentPage={data.page} totalPages={data.meta.totalPages} {buildUrl} /></div>
        {/if}
      {:else}
        <div class="empty-state">
          <i class="bi bi-journal" aria-hidden="true"></i>
          <h2>Belum ada artikel{activeCategory ? ` ${activeCategory.name}` : ''}</h2>
          <p>Artikel yang baru terbit akan muncul di sini.</p>
          <a class="theme-btn theme-btn--see-all theme-btn--sm" href="/index-article"><i class="bi bi-x-lg" aria-hidden="true"></i> Lihat semua artikel</a>
        </div>
      {/if}
    </section>

    <aside class="page-aside" aria-label="Tentang {siteName}">
      <SocialFollowCard socials={data.socials ?? []} {siteName} />
      <GoogleNewsFollow settings={data.settings} />
      <NewsletterSignup source="index" />
      <ContactCard settings={data.settings} />
      <MediaPartnerCard partners={data.partners} total={data.partnerTotal} />
      <AdBanner ad={data.adSidebar} adSlot="ad_2" size="sidebar" />
    </aside>
  </div>
</div>
