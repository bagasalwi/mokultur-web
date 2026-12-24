<script lang="ts">
  import { page } from '$app/stores';
  import type { Category } from '$lib/api';
  import Seo from '$components/common/Seo.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';

  const HINTS = {
    missing: 'Alamatnya mungkin salah ketik, atau isinya sudah dipindahkan atau dihapus. Cari judul atau topiknya, atau buka salah satu halaman di bawah.',
    denied: 'Akun yang kamu pakai tidak punya izin untuk membukanya. Kalau menurutmu ini keliru, hubungi kami.',
    server: 'Ada gangguan di server kami. Coba lagi beberapa saat lagi, atau buka halaman lain di bawah.',
  };

  // The layout data may be what failed to load, so everything read from it has a fallback.
  $: settings = $page.data.settings;
  $: siteName = settings?.site_name ?? 'Mokultur';

  let kind: keyof typeof HINTS;
  $: kind = $page.status >= 500 ? 'server' : $page.status === 401 || $page.status === 403 ? 'denied' : 'missing';
  // Our own messages name what is missing ("Artikel tidak ditemukan"); SvelteKit's are in English.
  $: message = ($page.error?.message ?? '').replace(/\.$/, '');
  $: ownMessage = /\b(tidak|sudah|khusus)\b/.test(message) ? message : '';
  $: title =
    kind === 'server'
      ? 'Halaman ini gagal dimuat'
      : ownMessage || (kind === 'denied' ? 'Kamu tidak punya akses ke halaman ini' : 'Halaman tidak ditemukan');

  $: categories = (($page.data.categories ?? []) as Category[]).slice(0, 6);
  $: links = [
    { href: '/', label: 'Beranda' },
    { href: '/index-article', label: 'Artikel terbaru' },
    ...(settings?.event_enabled === false ? [] : [{ href: '/event', label: 'Jadwal event' }]),
    ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name })),
    { href: '/contact', label: 'Kontak' },
  ];
</script>

<Seo {title} description={HINTS[kind]} path={null} robots="noindex" />

<div class="page-shell container-xl error-page">
  <p class="error-page__code">{$page.status}</p>
  <PageHeader {title} description={HINTS[kind]}>
    <div class="error-page__actions">
      {#if kind === 'server'}
        <a class="theme-btn theme-btn--dark" href="{$page.url.pathname}{$page.url.search}" data-sveltekit-reload><i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Coba lagi</a>
      {/if}
      <form class="find-box" role="search" action="/search" method="GET">
        <label class="visually-hidden" for="error-search">Cari di {siteName}</label>
        <i class="bi bi-search" aria-hidden="true"></i>
        <input id="error-search" name="q" type="search" placeholder="Cari judul atau topik" autocomplete="off" enterkeyhint="search" />
        <button type="submit" aria-label="Cari"><i class="bi bi-arrow-right" aria-hidden="true"></i></button>
      </form>
    </div>
    <nav class="error-page__links" aria-label="Halaman lain">
      <ul class="chip-row chip-row--wrap">
        {#each links as link (link.href)}<li><a href={link.href}>{link.label}</a></li>{/each}
      </ul>
    </nav>
  </PageHeader>
</div>

<style>
  .error-page { min-height: 60vh; padding-top: 2.5rem; }
  .error-page__code {
    display: inline-block;
    margin: 0 0 1rem;
    padding: 0.1em 0.3em;
    border-radius: 18px;
    background: var(--site-primary, #f1ff32);
    color: var(--site-primary-contrast, #111111);
    font-size: clamp(3.5rem, 10vw, 6rem);
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.04em;
    line-height: 1;
  }
  .error-page__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-top: 1.25rem; }
  .error-page__links { margin-top: 1rem; }
</style>
