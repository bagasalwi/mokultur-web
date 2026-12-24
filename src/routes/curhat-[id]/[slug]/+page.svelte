<script lang="ts">
  import type { PageData } from './$types';
  import { tick } from 'svelte';
  import { PUBLIC_API_URL } from '$env/static/public';
  import { curhatExcerpt, curhatPath } from '$lib/curhat';
  import { clip } from '$lib/format';
  import { imgSrcset, imgUrl } from '$lib/img';
  import { modal } from '$lib/modal';
  import { absoluteUrl } from '$lib/seo';
  import Seo from '$components/common/Seo.svelte';
  import ShareSheet from '$components/common/ShareSheet.svelte';
  import CurhatCard from '$components/curhatan/CurhatCard.svelte';
  import Breadcrumbs from '$components/ui/Breadcrumbs.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';

  export let data: PageData;

  $: c = data.curhatan;
  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: path = curhatPath(c);
  $: canonicalUrl = absoluteUrl(path);
  $: trail = [{ name: 'Curhatan', path: '/curhatan' }, { name: curhatExcerpt(c.curhatan, 48), path }];
  $: description = c.curhatan.trim().length > 100
    ? curhatExcerpt(c.curhatan, 158)
    : clip(`“${curhatExcerpt(c.curhatan, 100)}” Curhatan dari ${c.curhatanDari} di ${siteName}. Beri suka, bagikan, atau tulis ceritamu sendiri.`, 158);

  $: posting = {
    '@context': 'https://schema.org',
    '@type': 'SocialMediaPosting',
    '@id': canonicalUrl,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    headline: curhatExcerpt(c.curhatan, 110),
    text: c.curhatan,
    ...(c.createdAt ? { datePublished: c.createdAt } : {}),
    ...(c.gambar ? { image: c.gambar } : {}),
    author: { '@type': 'Person', name: c.curhatanDari },
    isPartOf: { '@type': 'WebPage', '@id': absoluteUrl('/curhatan'), name: 'Curhatan' },
    interactionStatistic: [
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/LikeAction', userInteractionCount: c.like ?? 0 },
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/ViewAction', userInteractionCount: c.view ?? 0 },
    ],
  };

  let shownId: number | null = null;
  let likes = 0;
  let voted = false;
  let downloadLoading = false;
  let actionError = '';

  let laporOpen = false;
  let laporSelected: number | null = null;
  let laporLoading = false;
  let laporDone = false;
  let laporError = '';
  let doneButton: HTMLButtonElement | null = null;

  // "Curhatan lain" opens another post in this same component.
  $: if (c.id !== shownId) startPost(c);

  function startPost(post: PageData['curhatan']) {
    shownId = post.id;
    likes = post.like ?? 0;
    voted = false;
    actionError = '';
    laporDone = false;
    closeLapor();
  }

  const laporOptions = [
    { id: 1, label: 'Ada kekerasan / ancaman', icon: 'bi-exclamation-triangle-fill', desc: 'Termasuk intimidasi atau glorifikasi kekerasan.' },
    { id: 2, label: 'Bocorin data pribadi orang', icon: 'bi-shield-exclamation', desc: 'Nama, kontak, atau identitas yang gak seharusnya dibuka.' },
    { id: 3, label: 'Ujaran kebencian', icon: 'bi-emoji-angry-fill', desc: 'Nyerang identitas atau kelompok, melewati batas wajar.' },
  ];

  function closeLapor() {
    laporOpen = false;
    laporSelected = null;
    laporError = '';
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Jakarta' });
  }

  async function handleUpvote() {
    if (voted) return;
    const { id } = c;
    const before = likes;
    voted = true;
    likes += 1;
    actionError = '';
    try {
      const res = await fetch(`${PUBLIC_API_URL}/api/curhatan/${id}/upvote`, { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: { likes?: number } = await res.json();
      if (id === c.id) likes = json.likes || likes;
    } catch {
      if (id !== c.id) return;
      voted = false;
      likes = before;
      actionError = 'Suka belum tersimpan. Coba lagi sebentar lagi.';
    }
  }

  async function handleLapor() {
    if (laporLoading) return;
    if (!laporSelected) {
      laporError = 'Pilih salah satu alasan dulu.';
      return;
    }
    laporError = '';
    laporLoading = true;
    try {
      const res = await fetch(`${PUBLIC_API_URL}/api/curhatan/${c.id}/lapor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ laporan: laporSelected }),
      });
      if (!res.ok) {
        laporError = res.status === 429
          ? 'Terlalu sering melapor. Tunggu sebentar, lalu coba lagi.'
          : 'Laporan belum terkirim karena server bermasalah. Coba lagi sebentar lagi.';
        return;
      }
      laporDone = true;
      await tick();
      doneButton?.focus();
    } catch {
      laporError = 'Laporan belum terkirim. Periksa koneksi internetmu, lalu coba lagi.';
    } finally {
      laporLoading = false;
    }
  }

  function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const lines: string[] = [];
    for (const para of text.split(/\n/)) {
      if (!para.trim()) { lines.push(''); continue; }
      const words = para.split(/\s+/);
      let line = '';
      for (const word of words) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
        else line = test;
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  function loadImage(url: string | null): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
      if (!url) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  function cssVar(name: string, fallback: string): string {
    if (typeof document === 'undefined') return fallback;
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  }

  function parseColor(input: string | null): { r: number; g: number; b: number } | null {
    if (!input) return null;
    const s = input.trim();
    if (s.startsWith('#')) {
      let h = s.slice(1);
      if (h.length === 3) h = h.split('').map(x => x + x).join('');
      if (h.length === 6) return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
    }
    const m = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) return { r: +m[1], g: +m[2], b: +m[3] };
    return null;
  }

  async function generateCanvas(): Promise<HTMLCanvasElement> {
    const W = 1080, H = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    const siteDark = cssVar('--site-dark', '#0a0a0a');
    const sitePrimary = cssVar('--site-primary', '#f1ff32');
    const siteAccentGlow = cssVar('--site-accent-glow', '#f1ff32');
    const accentRgb = parseColor(siteAccentGlow) ?? { r: 241, g: 255, b: 50 };

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, siteDark);
    bg.addColorStop(0.52, '#101827');
    bg.addColorStop(1, '#1f2937');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const accent = ctx.createRadialGradient(W, 0, 0, W, 0, 620);
    accent.addColorStop(0, `rgba(${accentRgb.r},${accentRgb.g},${accentRgb.b},0.75)`);
    accent.addColorStop(1, `rgba(${accentRgb.r},${accentRgb.g},${accentRgb.b},0)`);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, H);

    const PAD_X = 80, PAD_TOP = 90, PAD_BOTTOM = 110;

    const [logo, gambarImg] = await Promise.all([
      loadImage(data.settings?.site_logo ?? null),
      loadImage(c.gambar),
    ]);

    if (logo) {
      const logoH = 56;
      const logoW = (logo.width / logo.height) * logoH;
      ctx.drawImage(logo, W - PAD_X - logoW, PAD_TOP, logoW, logoH);
    }

    let cursorY = PAD_TOP + 80;
    const textLen = (c.curhatan || '').length;
    let showImg = !!gambarImg;
    let imgMaxH = 300;
    if (textLen > 220) showImg = false;
    else if (textLen > 180) imgMaxH = 220;

    if (showImg && gambarImg) {
      const ratio = gambarImg.width / gambarImg.height;
      const drawW = W - PAD_X * 2;
      let drawH = drawW / ratio;
      if (drawH > imgMaxH) drawH = imgMaxH;
      const r = 20;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(PAD_X + r, cursorY);
      ctx.arcTo(PAD_X + drawW, cursorY, PAD_X + drawW, cursorY + drawH, r);
      ctx.arcTo(PAD_X + drawW, cursorY + drawH, PAD_X, cursorY + drawH, r);
      ctx.arcTo(PAD_X, cursorY + drawH, PAD_X, cursorY, r);
      ctx.arcTo(PAD_X, cursorY, PAD_X + drawW, cursorY, r);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(gambarImg, PAD_X, cursorY, drawW, drawH);
      ctx.restore();
      cursorY += drawH + 36;
    }

    const maxW = W - PAD_X * 2;
    const footerY = H - PAD_BOTTOM;
    const textBottomLimit = footerY - 24;
    const quoteSpaceReserved = 90;
    const availableH = textBottomLimit - (cursorY + quoteSpaceReserved);

    let chosenSize = 32, chosenLines: string[] = [], chosenLineHeight = Math.round(32 * 1.3);
    for (let size = 64; size >= 32; size -= 4) {
      ctx.font = `800 ${size}px Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
      const lines = wrapText(ctx, c.curhatan, maxW);
      const lh = Math.round(size * 1.3);
      chosenSize = size; chosenLines = lines; chosenLineHeight = lh;
      if (lines.length * lh <= availableH) break;
    }

    const quoteSize = chosenSize >= 56 ? 180 : 140;
    ctx.fillStyle = sitePrimary;
    ctx.font = `italic 700 ${quoteSize}px Georgia, "Times New Roman", serif`;
    ctx.textBaseline = 'top';
    ctx.fillText('"', PAD_X - 10, cursorY - 50);
    cursorY += quoteSpaceReserved - 10;

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${chosenSize}px Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    ctx.textBaseline = 'top';

    const maxLinesFit = Math.max(1, Math.floor((textBottomLimit - cursorY) / chosenLineHeight));
    const linesToDraw = chosenLines.slice(0, maxLinesFit);
    if (chosenLines.length > maxLinesFit && linesToDraw.length > 0) {
      const last = linesToDraw[linesToDraw.length - 1];
      linesToDraw[linesToDraw.length - 1] = (last.replace(/\s*\S+$/, '') || last) + '…';
    }
    for (const line of linesToDraw) { ctx.fillText(line, PAD_X, cursorY); cursorY += chosenLineHeight; }

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD_X, footerY);
    ctx.lineTo(W - PAD_X, footerY);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 30px Inter, system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('— ' + c.curhatanDari, PAD_X, footerY + 26);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 22px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(window.location.host.replace(/^www\./, '') + '/curhatan', W - PAD_X, footerY + 32);
    ctx.textAlign = 'left';

    return canvas;
  }

  async function handleDownload() {
    if (downloadLoading) return;
    downloadLoading = true;
    actionError = '';
    try {
      const canvas = await generateCanvas();
      const a = document.createElement('a');
      a.download = `curhat-${c.id}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    } catch (err) {
      console.error('Unduh gagal:', err);
      actionError = 'Gambar belum bisa dibuat. Coba lagi.';
    } finally {
      downloadLoading = false;
    }
  }
</script>

<Seo
  title={`Curhatan: “${curhatExcerpt(c.curhatan, 36)}”`}
  shareTitle={`“${curhatExcerpt(c.curhatan, 60)}”, curhatan dari ${c.curhatanDari}`}
  {description}
  {path}
  type="article"
  image={c.gambar}
  {trail}
  jsonLd={[posting]}
/>

<svelte:head>
  {#if c.createdAt}<meta property="article:published_time" content={c.createdAt} />{/if}
</svelte:head>

<div class="page-shell container-xl curhat-post">
  <div>
    <Breadcrumbs {trail} />

    <article class="home-collab-card curhat-detail-hero">
      {#if c.gambar}
        <figure class="curhat-detail-hero__media">
          <img
            src={imgUrl(c.gambar, 1080)}
            srcset={imgSrcset(c.gambar, 1224)}
            sizes="(max-width: 1320px) 100vw, 1224px"
            alt="Gambar dari curhatan {c.curhatanDari}"
            fetchpriority="high"
            decoding="async"
          />
        </figure>
      {/if}

      <span class="curhat-detail-hero__quote" aria-hidden="true">&ldquo;</span>
      <h1 class="curhat-detail-hero__text">{c.curhatan}</h1>

      <ul class="curhat-post__facts">
        <li><i class="bi {c.userId ? 'bi-patch-check-fill' : 'bi-incognito'}" aria-hidden="true"></i> {c.curhatanDari}</li>
        <li><i class="bi bi-eye-fill" aria-hidden="true"></i> {c.view.toLocaleString('id-ID')} dilihat</li>
        {#if c.createdAt}
          <li><i class="bi bi-clock" aria-hidden="true"></i> <time datetime={c.createdAt}>{formatDate(c.createdAt)}</time></li>
        {/if}
      </ul>

      <div class="curhat-detail-hero__actions">
        <button type="button" class="theme-btn theme-btn--primary" aria-pressed={voted} on:click={handleUpvote}>
          <span>{likes}</span> <i class="bi bi-heart-fill" aria-hidden="true"></i> Suka
        </button>
        {#key c.id}
          <ShareSheet url={canonicalUrl} title={`Curhatan ${c.curhatanDari}`} triggerClass="theme-btn theme-btn--ghost" />
        {/key}
        <button type="button" class="theme-btn theme-btn--ghost" class:is-loading={downloadLoading} aria-busy={downloadLoading} on:click={handleDownload}>
          <i class="bi bi-download" aria-hidden="true"></i> {downloadLoading ? 'Memproses...' : 'Unduh'}
        </button>
        <button type="button" class="theme-btn theme-btn--ghost" aria-haspopup="dialog" on:click={() => (laporOpen = true)}>
          <i class="bi bi-flag" aria-hidden="true"></i> Lapor
        </button>
      </div>

      {#if actionError}<p class="curhat-post__error" role="alert">{actionError}</p>{/if}
    </article>
  </div>

  {#if data.related.length > 0}
    <section class="curhat-post__more" aria-labelledby="related-heading">
      <SectionHead title="Curhatan lain" headingId="related-heading" />
      <div class="curhat-post__grid">
        {#each data.related as item (item.id)}
          <CurhatCard {item} excerptLimit={160} />
        {/each}
      </div>
    </section>
  {/if}
</div>

{#if laporOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="report" on:click|self={closeLapor}>
    <div class="report__panel" role="dialog" aria-modal="true" aria-labelledby="report-title" tabindex="-1" use:modal={closeLapor}>
      <div class="report__head">
        <h2 id="report-title" class="report__title">Ada yang ganjal di curhatan ini?</h2>
        <button type="button" class="report__close" aria-label="Tutup" on:click={closeLapor}>
          <i class="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      </div>

      <div role="status">
        {#if laporDone}
          <p class="report__done">
            <i class="bi bi-check-circle-fill" aria-hidden="true"></i>
            Laporan berhasil dikirim. Terima kasih!
          </p>
        {/if}
      </div>

      {#if laporDone}
        <button type="button" class="theme-btn theme-btn--dark" bind:this={doneButton} on:click={closeLapor}>Tutup</button>
      {:else}
        <form on:submit|preventDefault={handleLapor}>
          <fieldset class="report__options">
            <legend>Pilih satu, biar admin bisa cek.</legend>
            {#each laporOptions as opt (opt.id)}
              <label class="report__option">
                <input type="radio" name="laporan" value={opt.id} bind:group={laporSelected} />
                <i class="bi {opt.icon}" aria-hidden="true"></i>
                <span>
                  <strong>{opt.label}</strong>
                  <small>{opt.desc}</small>
                </span>
              </label>
            {/each}
          </fieldset>
          {#if laporError}<p class="report__error" role="alert">{laporError}</p>{/if}
          <button type="submit" class="theme-btn theme-btn--primary" class:is-loading={laporLoading} aria-busy={laporLoading}>
            <i class="bi bi-send-fill" aria-hidden="true"></i> {laporLoading ? 'Mengirim...' : 'Kirim laporan'}
          </button>
        </form>
      {/if}
    </div>
  </div>
{/if}

<style>
  .curhat-post { --curhat-glow: color-mix(in srgb, var(--site-accent-glow, #f1ff32) 35%, transparent); }

  .curhat-detail-hero { border-radius: 28px; }
  /* Posts run to 250 characters, so the title keeps a size of its own. */
  .curhat-detail-hero__text { margin-bottom: 1.25rem; letter-spacing: -0.03em; overflow-wrap: anywhere; text-wrap: pretty; }

  .curhat-post__facts { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
  .curhat-post__facts li {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-width: 0;
    padding: 0.45rem 0.75rem;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  .curhat-post__facts i { color: var(--site-primary, #f1ff32); }

  .curhat-detail-hero__actions > :global(button:focus-visible) { outline: 3px solid #ffffff; outline-offset: 2px; }
  .curhat-post__error { margin: 0.75rem 0 0; color: #ffb4b4; font-size: 0.875rem; font-weight: 600; }

  .curhat-post__more { margin-top: 3rem; }
  .curhat-post__grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); align-items: start; gap: 1rem; }

  .report {
    position: fixed;
    inset: 0;
    z-index: 1080;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    background: rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(2px);
  }
  .report__panel {
    width: min(480px, 100%);
    max-height: 100%;
    overflow-y: auto;
    padding: 1.25rem;
    border-radius: 18px;
    background: var(--bs-body-bg, #ffffff);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    outline: none;
  }
  .report__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; margin-bottom: 0.75rem; }
  .report__title { margin: 0; padding-top: 0.55rem; font-size: 1.125rem; font-weight: 800; letter-spacing: -0.02em; line-height: 1.3; }
  .report__close {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.06);
    color: inherit;
  }
  .report__close:hover { background: rgba(0, 0, 0, 0.12); }

  .report__options { display: grid; gap: 0.5rem; min-width: 0; margin: 0 0 1rem; padding: 0; border: 0; }
  .report__options legend { float: none; margin: 0 0 0.75rem; color: #4b5563; font-size: 0.875rem; }
  .report__option {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr);
    align-items: center;
    gap: 0.75rem;
    min-height: 44px;
    padding: 0.75rem 0.85rem;
    border: 1px solid #d1d5db;
    border-radius: 12px;
    cursor: pointer;
    transition: border-color 160ms ease, background-color 160ms ease;
  }
  .report__option:hover { border-color: var(--site-dark, #111111); }
  .report__option:has(input:checked) { border-color: var(--site-dark, #111111); background: color-mix(in srgb, var(--site-primary, #f1ff32) 18%, #ffffff); }
  .report__option:has(input:focus-visible) { outline: 3px solid var(--site-dark, #111111); outline-offset: 2px; }
  .report__option input { width: 18px; height: 18px; accent-color: var(--site-dark, #111111); }
  .report__option input:focus-visible { outline: none; }
  .report__option i { font-size: 1.125rem; }
  .report__option strong { display: block; font-size: 0.9375rem; line-height: 1.3; }
  .report__option small { display: block; margin-top: 0.15rem; color: #4b5563; font-size: 0.8125rem; line-height: 1.4; }

  .report__error { margin: 0 0 1rem; color: #b91c1c; font-size: 0.875rem; font-weight: 600; }
  .report__done { display: flex; align-items: center; gap: 0.5rem; margin: 0 0 1rem; font-weight: 600; }
  .report__done i { color: #15803d; font-size: 1.25rem; }
  .report__panel button:focus-visible { outline: 3px solid var(--site-dark, #111111); outline-offset: 2px; }

  @media (max-width: 991px) {
    /* The post runs under the corner glow here, which is too bright for white text. */
    .curhat-detail-hero { --site-accent-glow: var(--curhat-glow); }
    .curhat-post__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  @media (max-width: 767px) {
    .curhat-detail-hero__actions > :global(button) { min-height: 44px; }
  }

  @media (max-width: 575px) {
    .curhat-detail-hero { border-radius: 20px; }
    .report { align-items: flex-end; padding: 0; }
    .report__panel { width: 100%; max-height: 92dvh; border-radius: 18px 18px 0 0; }
  }

  @media (max-width: 479px) {
    .curhat-post__grid { grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
  }
</style>
