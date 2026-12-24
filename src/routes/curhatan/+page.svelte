<script lang="ts">
  import type { PageData } from './$types';
  import { invalidateAll } from '$app/navigation';
  import { listCurhatan, type CurhatanItem } from '$lib/api';
  import { curhatExcerpt, curhatPath } from '$lib/curhat';
  import { absoluteUrl } from '$lib/seo';
  import Seo from '$components/common/Seo.svelte';
  import Breadcrumbs from '$components/ui/Breadcrumbs.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import CurhatCard from '$components/curhatan/CurhatCard.svelte';
  import CurhatForm from '$components/curhatan/CurhatForm.svelte';

  export let data: PageData;

  const VIEWS = [
    { filter: '', label: 'Terbaru', heading: 'Curhatan terbaru', title: 'Curhatan: Cerita Jujur Komunitas', when: '' },
    { filter: 'daily', label: 'Paling disukai hari ini', heading: 'Paling disukai hari ini', title: 'Curhatan Paling Disukai Hari Ini', when: 'hari ini' },
    { filter: 'weekly', label: 'Paling disukai minggu ini', heading: 'Paling disukai minggu ini', title: 'Curhatan Paling Disukai Minggu Ini', when: 'minggu ini' },
  ];
  const viewPath = (filter: string) => (filter ? `/curhatan?filter=${filter}` : '/curhatan');

  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: view = VIEWS.find((v) => v.filter === data.filter) ?? VIEWS[0];
  $: path = viewPath(view.filter);
  $: trail = [{ name: 'Curhatan', path: '/curhatan' }, ...(view.filter ? [{ name: view.label, path }] : [])];
  $: description = view.filter
    ? `Curhatan yang paling banyak disukai komunitas ${siteName} ${view.when}. Baca ceritanya, beri suka, atau tulis ceritamu sendiri, boleh anonim.`
    : `Baca cerita jujur komunitas ${siteName} tentang apa pun, lalu tulis ceritamu sendiri. Boleh anonim, maksimal 250 karakter, dan bisa disukai pembaca lain.`;

  $: listSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: view.title,
    description,
    url: absoluteUrl(path),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: data.curhatan.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: absoluteUrl(curhatPath(item)),
        name: curhatExcerpt(item.curhatan, 80),
      })),
    },
  };

  $: failed = data.failed;

  let items: CurhatanItem[] = data.curhatan;
  let meta = data.meta;
  let loadingMore = false;
  let loadError = false;

  $: if (data.curhatan) {
    items = data.curhatan;
    meta = data.meta;
    loadError = false;
  }

  function handleSubmitted(e: CustomEvent<CurhatanItem>) {
    items = [e.detail, ...items];
    meta = { ...meta, total: meta.total + 1 };
  }

  async function loadMore() {
    if (loadingMore || !meta.hasMore || meta.nextCursor == null) return;
    const { filter } = view;
    loadingMore = true;
    loadError = false;
    try {
      const res = await listCurhatan({ filter: filter || undefined, cursor: meta.nextCursor });
      if (filter !== view.filter) return;
      const known = new Set(items.map((item) => item.id));
      items = [...items, ...res.data.filter((item) => !known.has(item.id))];
      meta = res.meta;
    } catch {
      if (filter === view.filter) loadError = true;
    } finally {
      loadingMore = false;
    }
  }
</script>

<Seo
  title={view.title}
  {description}
  {path}
  robots={view.filter ? 'noindex, follow' : 'index, follow'}
  {trail}
  jsonLd={[listSchema]}
/>

<div class="page-shell container-xl curhat-page">
  <Breadcrumbs {trail} />

  <section id="submitCurhat" class="home-collab-card composer" aria-labelledby="curhat-heading">
    <div>
      <h1 id="curhat-heading" class="composer__title">Curhatan: mau cerita apa hari ini?</h1>
      <p class="composer__lead">
        Cerita jujurmu tentang apa pun, anonim atau tidak. Dibaca, didengar, dan disukai komunitas.
      </p>
      <ul class="composer__chips">
        <li><i class="bi bi-incognito" aria-hidden="true"></i> Boleh anonim</li>
        <li><i class="bi bi-shield-check" aria-hidden="true"></i> Aman</li>
        <li><i class="bi bi-chat-heart" aria-hidden="true"></i> Dibaca komunitas</li>
      </ul>
    </div>
    <div class="composer__form">
      <CurhatForm {siteName} user={data.user ?? null} on:submitted={handleSubmitted} />
    </div>
  </section>

  <section aria-labelledby="curhat-list-heading">
    <SectionHead
      title={view.heading}
      headingId="curhat-list-heading"
      sub={!view.filter && meta.total > 0 ? `${meta.total.toLocaleString('id-ID')} curhatan` : null}
    />

    <nav class="curhat-views" aria-label="Urutkan curhatan">
      <ul class="chip-row">
        {#each VIEWS as v (v.filter)}
          <li>
            <a
              href={viewPath(v.filter)}
              class:is-active={v === view}
              aria-current={v === view ? 'page' : undefined}
              rel={v.filter ? 'nofollow' : undefined}
              data-sveltekit-noscroll
            >
              {#if v.filter}<i class="bi bi-heart-fill" aria-hidden="true"></i>{/if}
              {v.label}
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    {#if items.length > 0}
      <div class="curhat-masonry">
        {#each items as item (item.id)}
          <div class="curhat-masonry__item">
            <CurhatCard {item} excerptLimit={240} />
          </div>
        {/each}
      </div>
    {:else if failed}
      <div class="empty-state" role="alert">
        <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
        <h3>Curhatan belum bisa dimuat</h3>
        <p>Server sedang bermasalah. Coba lagi sebentar lagi.</p>
        <button type="button" class="theme-btn theme-btn--dark" on:click={() => invalidateAll()}>Coba lagi</button>
      </div>
    {:else}
      <div class="empty-state">
        <i class="bi bi-chat-dots" aria-hidden="true"></i>
        <h3>Sepi nih.</h3>
        {#if view.filter}
          <p>Belum ada curhatan yang disukai {view.when}.</p>
          <a href="/curhatan" class="theme-btn theme-btn--dark" data-sveltekit-noscroll>Lihat curhatan terbaru</a>
        {:else}
          <p>Jadi yang pertama nulis di sini?</p>
          <a href="#submitCurhat" class="theme-btn theme-btn--dark">Tulis curhatan</a>
        {/if}
      </div>
    {/if}

    {#if items.length > 0 && meta.hasMore && meta.nextCursor != null}
      <div class="curhat-more">
        {#if loadError}
          <p role="alert">Curhatan berikutnya belum bisa dimuat. Periksa koneksi internetmu, lalu coba lagi.</p>
        {/if}
        <button type="button" class="theme-btn theme-btn--dark" class:is-loading={loadingMore} aria-busy={loadingMore} on:click={loadMore}>
          {#if loadingMore}
            <i class="bi bi-hourglass-split" aria-hidden="true"></i> Memuat...
          {:else if loadError}
            <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Coba lagi
          {:else}
            Muat lebih banyak <i class="bi bi-arrow-down" aria-hidden="true"></i>
          {/if}
        </button>
      </div>
    {/if}
  </section>
</div>

<style>
  .curhat-page { --curhat-glow: color-mix(in srgb, var(--site-accent-glow, #f1ff32) 35%, transparent); }

  .composer {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    align-items: center;
    gap: 1.75rem;
    margin-bottom: 2rem;
    padding: 1.75rem;
    border-radius: 28px;
  }

  .composer__title {
    margin: 0 0 0.75rem;
    color: #ffffff;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.08;
    text-wrap: balance;
  }
  .composer__lead { max-width: 52ch; margin: 0 0 1.25rem; color: rgba(255, 255, 255, 0.82); font-size: 1rem; line-height: 1.55; }

  .composer__chips { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
  .composer__chips li {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.75rem;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.2;
  }

  .composer__form { padding: 1.25rem; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 18px; background: rgba(0, 0, 0, 0.55); }

  .curhat-views { margin-bottom: 1.25rem; }

  .curhat-more { display: grid; justify-items: center; gap: 0.75rem; margin-top: 1.5rem; }
  .curhat-more p { max-width: 46ch; margin: 0; color: #4b5563; font-size: 0.875rem; text-align: center; }

  @media (max-width: 991px) {
    /* One column puts the title under the corner glow, which is too bright for white text. */
    .composer { --site-accent-glow: var(--curhat-glow); grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
  }

  @media (max-width: 575px) {
    .composer { padding: 1.25rem 1rem; border-radius: 20px; }
    .composer__form { padding: 1rem; }
  }
</style>
