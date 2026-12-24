<script lang="ts">
  import type { PageData } from './$types';
  import Seo from '$components/common/Seo.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import NewsroomBlock from '$components/home/NewsroomBlock.svelte';
  import LatestList from '$components/home/LatestList.svelte';
  import Pagination from '$components/common/Pagination.svelte';
  import PopularArticlesCard from '$components/common/PopularArticlesCard.svelte';
  import { absoluteUrl, articleItemList } from '$lib/seo';
  import { clip, tagLabel, timeAgo } from '$lib/format';
  import { paginationPath } from '$lib/pagination';

  export let data: PageData;

  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: label = tagLabel(data.tag.name);
  $: base = `/tag/${data.tag.slug}`;
  $: trail = [{ name: label, path: base }];
  $: page = data.meta.page;
  $: total = data.meta.total.toLocaleString('id-ID');
  $: newest = data.articles[0] ?? null;

  $: title = `Artikel ${label} Terbaru${page > 1 ? ` · Halaman ${page}` : ''}`;
  $: headlines = data.articles.slice(0, 3).map((a) => a.title).join('; ');
  $: description = clip(
    !headlines
      ? `Artikel dengan tag ${label} di ${siteName}.`
      : page > 1
        ? `Halaman ${page} artikel dengan tag ${label} di ${siteName}: ${headlines}`
        : `${total} artikel dengan tag ${label} di ${siteName}. Terbaru: ${headlines}`,
    158,
  );
  // Tags with fewer than three articles stay out of the index (and the sitemap).
  $: robots = data.meta.total >= 3 ? 'index, follow' : 'noindex, follow';

  $: buildUrl = (n: number) => paginationPath(base, n);
  // The first page opens with the newest five as a lead block, like a category page.
  $: showFeature = page === 1 && data.articles.length >= 3;
  $: featured = showFeature ? data.articles.slice(0, 5) : [];
  $: listed = showFeature ? data.articles.slice(5) : data.articles;
  $: listTitle = showFeature ? 'Artikel lainnya' : page > 1 ? `${label} · Halaman ${page}` : `Artikel ${label}`;
</script>

<Seo
  {title}
  {description}
  path={buildUrl(page)}
  {robots}
  prev={page > 1 ? buildUrl(page - 1) : null}
  next={page < data.meta.totalPages ? buildUrl(page + 1) : null}
  {trail}
  jsonLd={[{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: absoluteUrl(buildUrl(page)), mainEntity: articleItemList(data.articles.slice(0, 10)) }]}
/>

<div class="page-shell container-xl">
  <PageHeader title={label} lead="Tag" {trail}>
    <svelte:fragment slot="meta">
      <span>{total} artikel</span>
      {#if page > 1}<span>Halaman {page} dari {data.meta.totalPages}</span>{:else if newest}<span>Terbaru {timeAgo(newest.publishDate).toLowerCase()}</span>{/if}
    </svelte:fragment>
  </PageHeader>

  <div class="page-grid">
    <div>
      {#if showFeature}
        <section class:page-feature={listed.length > 0} aria-label="Sorotan {label}">
          <NewsroomBlock articles={featured} heading="h2" />
        </section>
      {/if}

      {#if listed.length}
        <section aria-labelledby="tag-list-heading">
          <SectionHead title={listTitle} headingId="tag-list-heading" />
          <LatestList articles={listed} />
        </section>
      {:else if !showFeature}
        <div class="empty-state">
          <i class="bi bi-tag" aria-hidden="true"></i>
          <h2>Belum ada artikel dengan tag ini</h2>
          <p>Coba jelajahi tag lain atau kembali ke beranda.</p>
        </div>
      {/if}

      {#if data.meta.totalPages > 1}
        <div class="page-pager"><Pagination currentPage={page} totalPages={data.meta.totalPages} {buildUrl} /></div>
      {/if}
    </div>

    {#if data.popularArticles.length}
      <aside class="page-aside page-aside--sticky" aria-label="Artikel populer">
        <PopularArticlesCard articles={data.popularArticles} headingId="tag-popular" />
      </aside>
    {/if}
  </div>
</div>
