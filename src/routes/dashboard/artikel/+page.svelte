<script lang="ts">
  import ChannelTitle from '$components/ui/ChannelTitle.svelte';
  import { invalidateAll } from '$app/navigation';
  import { imgUrl } from '$lib/img';
  import { buildPageTitle } from '$lib/seo';
  import type { PageData } from './$types';

  export let data: PageData;

  const FILTERS = [
    { key: 'all', label: 'Semua' },
    { key: 'published', label: 'Tayang' },
    { key: 'draft', label: 'Draf' },
  ];
  const EMPTY: Record<string, { title: string; text: string }> = {
    all: { title: 'Kamu belum punya artikel', text: 'Artikel yang ditulis atas nama kamu akan muncul di sini.' },
    published: { title: 'Belum ada artikel yang tayang', text: 'Artikelmu muncul di sini begitu ditayangkan.' },
    draft: { title: 'Belum ada draf tersimpan', text: 'Tulisan yang belum tayang akan muncul di sini.' },
  };

  const formatNumber = (n: number) => n.toLocaleString('id-ID');
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

  function href(filter: string, page = 1): string {
    const q = new URLSearchParams();
    if (filter !== 'all') q.set('status', filter);
    if (page > 1) q.set('page', String(page));
    const s = q.toString();
    return s ? `/dashboard/artikel?${s}` : '/dashboard/artikel';
  }

  let reloading = false;
  async function reload() { reloading = true; try { await invalidateAll(); } finally { reloading = false; } }

  $: page = data.page;
  $: lastPage = Math.max(1, Math.ceil(data.total / data.perPage));
  $: intro = data.failed
    ? 'Artikel yang ditulis atas nama kamu.'
    : data.filter === 'published'
      ? `${formatNumber(data.total)} artikel sudah tayang.`
      : data.filter === 'draft'
        ? `${formatNumber(data.total)} draf belum tayang.`
        : `${formatNumber(data.total)} artikel atas nama kamu.`;
  $: empty = page > 1 ? { title: 'Halaman ini kosong', text: 'Artikelmu ada di halaman sebelumnya.' } : EMPTY[data.filter];
</script>

<svelte:head><title>{buildPageTitle(page > 1 ? `Artikel Saya · Halaman ${page}` : 'Artikel Saya', data.settings?.site_name ?? 'Mokultur')}</title></svelte:head>

<section aria-labelledby="me-articles-heading">
  <div class="me-head">
    <div>
      <h2 id="me-articles-heading"><ChannelTitle title="Artikel Saya" /></h2>
      <p>{intro}</p>
    </div>
    {#if data.profile.username}
      <a class="theme-btn theme-btn--see-all theme-btn--sm" href="/@{data.profile.username}">Lihat di profil publik <i class="bi bi-arrow-up-right" aria-hidden="true"></i></a>
    {/if}
  </div>

  {#if data.summary}
    <dl class="me-card my-stats">
      <div><dt>Total artikel</dt><dd>{formatNumber(data.summary.total)}</dd></div>
      <div><dt>Tayang</dt><dd>{formatNumber(data.summary.published)}</dd></div>
      <div><dt>Draf</dt><dd>{formatNumber(data.summary.drafts)}</dd></div>
      <div><dt>Kali dibaca</dt><dd>{formatNumber(data.summary.views)}</dd></div>
    </dl>
  {/if}

  <nav class="my-filter" aria-label="Saring artikel">
    <ul class="chip-row">
      {#each FILTERS as f (f.key)}
        <li><a href={href(f.key)} class:is-active={data.filter === f.key} aria-current={data.filter === f.key ? 'page' : undefined}>{f.label}</a></li>
      {/each}
    </ul>
  </nav>

  {#if data.failed}
    <div class="me-empty" role="alert">
      <i class="bi bi-wifi-off" aria-hidden="true"></i>
      <h3>Belum dapat dimuat</h3>
      <p>Daftar artikel belum dapat dimuat.</p>
      <button class="theme-btn theme-btn--primary theme-btn--sm" class:is-loading={reloading} on:click={reload}>{reloading ? 'Memuat…' : 'Coba lagi'}</button>
    </div>
  {:else if data.posts.length}
    <ul class="me-list my-list">
      {#each data.posts as post (post.id)}
        <li class="reader-item">
          {#if post.image}
            <span class="reader-item__image"><img src={imgUrl(post.image, 320)} alt="" width="160" height="120" loading="lazy" decoding="async" /></span>
          {/if}
          <div class="reader-item__body">
            <div class="reader-item__meta">
              <span class="my-status" class:my-status--live={post.isPublished}>{post.isPublished ? 'Tayang' : 'Draf'}</span>
              {#if post.categoryName}<span>{post.categoryName}</span>{/if}
              {#if post.publishDate}<time datetime={post.publishDate}>{formatDate(post.publishDate)}</time>{/if}
              {#if post.isPublished || post.views}<span><i class="bi bi-eye" aria-hidden="true"></i> {formatNumber(post.views)} kali dibaca</span>{/if}
            </div>
            <h3>{#if post.isPublished}<a href="/article/{post.id}/{post.slug}">{post.title}</a>{:else}{post.title}{/if}</h3>
          </div>
        </li>
      {/each}
    </ul>
    {#if lastPage > 1}
      <nav class="me-pager" aria-label="Halaman artikel saya">
        {#if page > 1}<a class="theme-btn theme-btn--see-all theme-btn--sm" href={href(data.filter, page - 1)}><i class="bi bi-arrow-left" aria-hidden="true"></i> Sebelumnya</a>{/if}
        <span>Halaman {page} dari {lastPage}</span>
        {#if page < lastPage}<a class="theme-btn theme-btn--see-all theme-btn--sm" href={href(data.filter, page + 1)}>Berikutnya <i class="bi bi-arrow-right" aria-hidden="true"></i></a>{/if}
      </nav>
    {/if}
  {:else}
    <div class="me-empty">
      <i class="bi bi-file-text" aria-hidden="true"></i>
      <h3>{empty.title}</h3>
      <p>{empty.text}</p>
      {#if page > 1}<a class="theme-btn theme-btn--see-all theme-btn--sm" href={href(data.filter)}>Ke halaman pertama</a>
      {:else if data.filter !== 'all'}<a class="theme-btn theme-btn--see-all theme-btn--sm" href={href('all')}>Lihat semua artikel</a>{/if}
    </div>
  {/if}
</section>

<style>
  .my-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; margin: 0; }
  .my-stats dt { color: var(--bs-secondary-color, #6b7280); font-size: 0.75rem; font-weight: 700; }
  .my-stats dd { margin: 0.15rem 0 0; font-size: 1.25rem; font-weight: 800; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .my-filter { margin-bottom: 1.25rem; }
  .my-list { margin: 0; padding: 0; list-style: none; }
  .reader-item__meta { align-items: center; }
  .my-status { padding: 0.1rem 0.55rem; border-radius: 999px; background: #f3f4f6; color: #4b5563; font-weight: 700; }
  .my-status--live { background: #f0fdf4; color: #166534; }

  @media (max-width: 575px) {
    .my-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
</style>
