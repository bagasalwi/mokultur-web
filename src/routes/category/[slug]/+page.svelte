<script lang="ts">
  import type { PageData } from './$types';
  import Seo from '$components/common/Seo.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import Pagination from '$components/common/Pagination.svelte';
  import NewsroomBlock from '$components/home/NewsroomBlock.svelte';
  import LatestList from '$components/home/LatestList.svelte';
  import PopularArticlesCard, { RANGE_LABELS } from '$components/common/PopularArticlesCard.svelte';
  import FollowTopic from '$components/reader/FollowTopic.svelte';
  import { absoluteUrl, articleItemList } from '$lib/seo';
  import { clip, timeAgo } from '$lib/format';
  import type { ReaderInterest } from '$lib/reader';

  export let data: PageData;

  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: category = data.category;
  $: base = `/category/${category.slug}`;
  $: trail = [{ name: category.name, path: base }];
  $: isSearch = !!data.search;
  $: isPopular = data.sort === 'popular';
  $: isLatest = !isSearch && !isPopular;
  // The lead block only makes sense on the front page of the latest view.
  $: showFeature = data.page === 1 && isLatest && data.articles.length >= 3;
  $: featured = showFeature ? data.articles.slice(0, 5) : [];
  $: listed = showFeature ? data.articles.slice(5) : data.articles;
  $: newest = isLatest && data.page === 1 ? data.articles[0] : null;
  $: description = category.description || `Berita dan ulasan ${category.name} terbaru dari ${siteName}.`;

  $: title = `${isSearch ? `Cari "${data.search}" di ${category.name}` : isPopular ? `Terpopuler di ${category.name}` : `Artikel ${category.name} Terbaru`}${data.page > 1 ? ` · Halaman ${data.page}` : ''}`;
  $: headlines = data.articles.slice(0, 3).map((a) => a.title).join('; ');
  // Some categories carry one short CMS line; the newest headlines say what is inside.
  $: metaDescription = clip(
    !isLatest || !headlines || (data.page === 1 && description.length >= 110)
      ? description
      : data.page > 1
        ? `Halaman ${data.page} artikel ${category.name} di ${siteName}: ${headlines}`
        : `${description.replace(/[.\s]+$/, '')}. Terbaru: ${headlines}`,
    158,
  );

  let interests: ReaderInterest[] = [];
  $: interests = data.interests;
  $: followed = !!data.interest && interests.includes(data.interest);
  $: returnTo = `${base}${data.page > 1 ? `?page=${data.page}` : ''}`;

  $: listTitle = isSearch
    ? `Hasil “${data.search}”`
    : isPopular
      ? `Terpopuler di ${category.name}`
      : data.page > 1
        ? `${category.name} · Halaman ${data.page}`
        : `Terbaru di ${category.name}`;

  // Reactive, so the links follow a new sort or search without a full page load.
  $: href = (page: number, sort: string = data.sort): string => {
    const q = new URLSearchParams();
    if (data.search) q.set('search', data.search);
    if (sort === 'popular') q.set('sort', 'popular');
    if (page > 1) q.set('page', String(page));
    return `${base}${q.size ? `?${q}` : ''}`;
  };
  $: buildUrl = (page: number) => href(page);
  $: path = href(data.page);
</script>

<Seo
  {title}
  description={metaDescription}
  {path}
  robots={isLatest ? 'index, follow' : 'noindex, follow'}
  prev={isLatest && data.page > 1 ? href(data.page - 1) : null}
  next={isLatest && data.page < data.meta.totalPages ? href(data.page + 1) : null}
  {trail}
  jsonLd={[{ '@context': 'https://schema.org', '@type': isSearch ? 'SearchResultsPage' : 'CollectionPage', name: title, description: metaDescription, url: absoluteUrl(path), mainEntity: articleItemList(data.articles.slice(0, 10)) }]}
/>

<div class="page-shell container-xl">
  <PageHeader title={category.name} lead="Kategori" {description} {trail}>
    <svelte:fragment slot="meta">
      <span>{data.meta.total.toLocaleString('id-ID')} artikel</span>
      {#if newest}<span>Terbaru {timeAgo(newest.publishDate).toLowerCase()}</span>{/if}
    </svelte:fragment>

    <svelte:fragment slot="tools">
      {#if data.interest}
        <FollowTopic interest={data.interest} label={category.name} bind:interests loggedIn={!!data.user} {returnTo} />
      {/if}
      <form class="find-box" role="search" action={base} method="GET">
        <label class="visually-hidden" for="cat-search-input">Cari di {category.name}</label>
        <i class="bi bi-search" aria-hidden="true"></i>
        <input id="cat-search-input" name="search" type="search" placeholder="Cari di {category.name}…" value={data.search ?? ''} autocomplete="off" enterkeyhint="search" />
        {#if isPopular}<input type="hidden" name="sort" value="popular" />{/if}
        <button type="submit" aria-label="Cari"><i class="bi bi-arrow-right" aria-hidden="true"></i></button>
      </form>
    </svelte:fragment>

    {#if data.categories?.length}
      <nav aria-label="Kategori lain">
        <ul class="chip-row">
          <li><a href="/index-article">Semua</a></li>
          {#each data.categories as item (item.slug)}
            <li><a href="/category/{item.slug}" class:is-active={item.slug === category.slug} aria-current={item.slug === category.slug ? 'page' : undefined}>{item.name}</a></li>
          {/each}
        </ul>
      </nav>
    {/if}
  </PageHeader>

  <div class="page-grid">
    <div>
      {#if showFeature}
        <section class="page-feature" aria-label="Sorotan {category.name}">
          <NewsroomBlock articles={featured} showCategory={false} heading="h2" />
        </section>
      {/if}

      <section aria-labelledby="cat-list-heading">
        <SectionHead title={listTitle} headingId="cat-list-heading">
          <div slot="action" class="seg" role="group" aria-label="Urutkan">
            <a href={href(1, 'latest')} class:is-active={!isPopular} aria-current={!isPopular ? 'true' : undefined}>Terbaru</a>
            <a href={href(1, 'popular')} class:is-active={isPopular} aria-current={isPopular ? 'true' : undefined}>Terpopuler</a>
          </div>
        </SectionHead>

        {#if listed.length}
          <LatestList articles={listed} showCategory={false} />
        {:else if isSearch}
          <div class="empty-state">
            <i class="bi bi-search" aria-hidden="true"></i>
            <h3>Tidak ada artikel “{data.search}” di {category.name}</h3>
            <p>Coba kata kunci lain, atau lihat semua artikel {category.name}.</p>
            <a class="theme-btn theme-btn--see-all theme-btn--sm" href={base}><i class="bi bi-x-lg" aria-hidden="true"></i> Hapus pencarian</a>
          </div>
        {:else if !showFeature}
          <div class="empty-state">
            <i class="bi bi-journal" aria-hidden="true"></i>
            <h3>Belum ada artikel di sini</h3>
            <p>Artikel {category.name} yang baru terbit akan muncul di halaman ini.</p>
          </div>
        {/if}

        {#if data.meta.totalPages > 1}
          <div class="page-pager"><Pagination currentPage={data.meta.page} totalPages={data.meta.totalPages} {buildUrl} /></div>
        {/if}
      </section>
    </div>

    <aside class="page-aside page-aside--sticky" aria-label="Pelengkap {category.name}">
      <PopularArticlesCard
        title="Populer di {category.name}"
        headingId="cat-popular"
        ranges={(['today', 'week', 'month', 'all'] as const).map((key) => ({ key, label: RANGE_LABELS[key], articles: data.popular[key] }))}
        initial={data.popularInitial}
        moreHref={href(1, 'popular')}
        showCategory={false}
      />

      {#if data.interest && !followed}
        <section class="cat-follow">
          <h2>Ikuti {category.name}</h2>
          <p>Artikel {category.name} akan lebih sering muncul di feed <strong>Untuk Kamu</strong> milikmu.</p>
          <FollowTopic interest={data.interest} label={category.name} bind:interests loggedIn={!!data.user} {returnTo} tone="on-dark" />
        </section>
      {/if}
    </aside>
  </div>
</div>

<style>
  .cat-follow {
    padding: 1.25rem;
    border-radius: 18px;
    color: #fff;
    background:
      radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--site-accent-glow, #f1ff32) 65%, transparent), transparent 45%),
      linear-gradient(135deg, var(--site-dark, #0a0a0a), #101827 55%, #1f2937);
  }
  .cat-follow h2 { margin: 0; font-size: 1.125rem; font-weight: 800; color: #fff; }
  .cat-follow p { margin: 0.35rem 0 0.9rem; font-size: 0.8125rem; line-height: 1.5; color: rgba(255, 255, 255, 0.75); }
  .cat-follow strong { color: var(--site-primary, #f1ff32); }
  .cat-follow :global(:is(a, button):focus-visible) { outline: 3px solid #fff; outline-offset: 2px; }
</style>
