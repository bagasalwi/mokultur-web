<script lang="ts">
  /**
   * mokultur.com/comifuro23 — archive of the CF23 Cosplan Card campaign. The
   * event ended on 1 November 2026. The generator that lived here is kept in
   * $lib/cf23/CosplanCardMaker.svelte for a next Comifuro.
   */
  import type { PageData } from './$types';
  import Seo from '$components/common/Seo.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import LatestList from '$components/home/LatestList.svelte';

  export let data: PageData;

  const path = '/comifuro23';
  const title = 'Cosplan Card Comic Frontier 23 (CF23)';
  const description = 'Arsip Cosplan Card CF23, kartu rencana cosplay untuk Comic Frontier 23 di ICE BSD, 31 Oktober–1 November 2026. Acaranya sudah selesai, baca liputannya.';
  const trail = [{ name: 'Cosplan Card CF23', path }];
  const image = { url: '/assets/og/comifuro23.jpg?v=6', width: 1200, height: 630, alt: 'Contoh Cosplan Card Comic Frontier 23 untuk Day 1 dan Day 2' };

  $: siteName = data.settings?.site_name ?? 'Mokultur';
</script>

<Seo {title} shareTitle={title} {description} {path} {image} {trail} />

<div class="page-shell container-xl">
  <PageHeader title="Cosplan Card CF23" description="Comic Frontier 23 sudah selesai, dan pembuat kartunya sudah ditutup." {trail}>
    <svelte:fragment slot="meta">
      <span>Arsip</span>
      <span>ICE BSD</span>
      <span>31 Oktober–1 November 2026</span>
    </svelte:fragment>
  </PageHeader>

  <div class="cf23-archive">
    <img src={image.url} width={image.width} height={image.height} alt={image.alt} fetchpriority="high" />
    <div>
      <p>Cosplan Card adalah kartu rencana cosplay untuk Day 1 dan Day 2. Menjelang acara, pengunjung mengisi nama, karakter, dan foto di halaman ini, lalu mengunggah kartunya ke feed dan story Instagram.</p>
      <p>Kartu yang pernah kamu buat hanya tersimpan di perangkatmu, bukan di {siteName}.</p>
      {#if data.settings?.event_enabled !== false}
        <a class="theme-btn theme-btn--see-all" href="/event"><i class="bi bi-calendar3" aria-hidden="true"></i> Lihat jadwal event</a>
      {/if}
    </div>
  </div>

  <section aria-labelledby="cf23-coverage">
    <SectionHead title="Liputan Comifuro 23" headingId="cf23-coverage" />
    {#if data.coverage.length}
      <LatestList articles={data.coverage} />
    {:else}
      <div class="empty-state">
        <i class="bi bi-newspaper" aria-hidden="true"></i>
        <h3>Liputan belum bisa dimuat</h3>
        <p>Coba muat ulang halaman ini, atau <a href="/search?q=comifuro">cari artikel Comifuro</a>.</p>
      </div>
    {/if}
  </section>
</div>

<style>
  .cf23-archive { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 2rem; align-items: center; margin-bottom: 2.5rem; }
  .cf23-archive img { width: 100%; height: auto; border-radius: 18px; }
  .cf23-archive p { max-width: 65ch; margin: 0 0 1rem; line-height: 1.65; }

  @media (max-width: 991px) {
    .cf23-archive { grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
  }
</style>
