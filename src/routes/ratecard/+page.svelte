<script lang="ts">
  import type { PageData } from './$types';
  import type { RatecardPackage, RatecardSection } from '$lib/api';
  import Seo from '$components/common/Seo.svelte';
  import Breadcrumbs from '$components/ui/Breadcrumbs.svelte';
  import { clip } from '$lib/format';

  export let data: PageData;

  const path = '/ratecard';
  const trail = [{ name: 'Ratecard', path }];

  $: rc = data.ratecard;
  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: whatsapp = rc.contact.whatsapp;
  $: email = rc.contact.email?.includes('@') ? rc.contact.email : null;

  const idr = (value: number) => `Rp${value.toLocaleString('id-ID')}`;
  const usd = (value: number) => `US$${value.toLocaleString('en-US')}`;

  /** "Monthly Partnership", or "Template Create Content – All platform Reels" when the package has its own name. */
  const packageLabel = (section: RatecardSection, pkg: RatecardPackage) =>
    pkg.name === section.title ? section.title : `${section.title} – ${pkg.name}`;

  function orderMessage(section: RatecardSection, pkg: RatecardPackage): string {
    const price = pkg.priceIdr > 0 ? ` (${idr(pkg.priceIdr)})` : '';
    return `Halo ${siteName}! Saya tertarik dengan paket ${packageLabel(section, pkg)}${price} dari ratecard.\n\nNama brand: \nRencana tayang: \n\nTerima kasih.`;
  }

  function orderHref(section: RatecardSection, pkg: RatecardPackage): string | null {
    const text = orderMessage(section, pkg);
    if (whatsapp) return `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
    if (email) return `mailto:${email}?subject=${encodeURIComponent(`Ratecard: ${packageLabel(section, pkg)}`)}&body=${encodeURIComponent(text)}`;
    return null;
  }

  $: generalHref = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Halo ${siteName}! Saya ingin bertanya tentang ratecard kolaborasi.`)}`
    : null;
  $: mailHref = email ? `mailto:${email}?subject=${encodeURIComponent(`Ratecard ${siteName}`)}` : null;

  $: lowest = rc.sections.flatMap((s) => s.packages.map((p) => p.priceIdr)).filter((v) => v > 0).sort((a, b) => a - b)[0];
  $: description = rc.intro
    ?? `Ratecard kolaborasi konten ${siteName}${lowest ? `, mulai ${idr(lowest)}` : ''}.`;
  $: titleNamesSite = rc.title.toLowerCase().includes(siteName.toLowerCase());

  function isInstagram(url: string): boolean {
    try {
      return /(^|\.)instagram\.com$/i.test(new URL(url).hostname);
    } catch {
      return false;
    }
  }

  const exampleLabel = (url: string, label: string | null, index: number) =>
    label ?? (isInstagram(url) ? `Contoh ${index + 1} di Instagram` : `Contoh ${index + 1}`);
</script>

<!-- Shared by link with brands; deliberately kept out of search results. -->
<Seo
  title={rc.title}
  withSiteName={!titleNamesSite}
  description={clip(description, 158)}
  {path}
  robots="noindex, nofollow"
  {trail}
/>

<div class="rc page-shell container-xl">
  <Breadcrumbs {trail} />

  <header class="rc-hero">
    <div>
      <h1>{rc.title}</h1>
      {#if rc.intro}<p class="rc-hero__intro">{rc.intro}</p>{/if}
      <div class="rc-actions">
        {#if generalHref}
          <a class="theme-btn theme-btn--primary" href={generalHref} target="_blank" rel="noopener"><i class="bi bi-whatsapp" aria-hidden="true"></i> Chat WhatsApp</a>
        {/if}
        {#if mailHref}
          <a class="theme-btn theme-btn--ghost" href={mailHref}><i class="bi bi-envelope" aria-hidden="true"></i><span class="rc-mail">{email}</span></a>
        {/if}
        {#if rc.mediaProfile}
          <a class="theme-btn theme-btn--ghost" href={rc.mediaProfile.url} target="_blank" rel="noopener">
            <i class="bi bi-file-earmark-pdf" aria-hidden="true"></i> {rc.mediaProfile.label ?? 'Profil media'} (PDF)
          </a>
        {/if}
      </div>
    </div>

    {#if rc.insight.stats.length}
      <section class="rc-insight" aria-label="Statistik {siteName}">
        <dl>
          {#each rc.insight.stats as stat, i (i)}
            <div class="rc-stat">
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
              {#if stat.hint}<dd class="rc-stat__hint">{stat.hint}</dd>{/if}
            </div>
          {/each}
        </dl>
        {#if rc.insight.caption}<p class="rc-insight__caption"><i class="bi bi-instagram" aria-hidden="true"></i> {rc.insight.caption}</p>{/if}
      </section>
    {/if}
  </header>

  {#if rc.sections.length > 1}
    <nav class="rc-nav" aria-label="Daftar layanan">
      <ul class="chip-row rc-nav__list">
        {#each rc.sections as section, i (i)}
          <li><a href="#{section.id}" class:rc-nav__featured={section.featured}>{#if section.featured}<i class="bi bi-stars" aria-hidden="true"></i>{/if}{section.title}</a></li>
        {/each}
      </ul>
    </nav>
  {/if}

  <div class="rc-sections">
    {#each rc.sections as section, i (i)}
      <section id={section.id} class="rc-section" class:rc-section--featured={section.featured} aria-labelledby="{section.id}-title">
        <h2 id="{section.id}-title">{section.title}</h2>
        {#if section.meta}<p class="rc-section__meta">{section.meta}</p>{/if}

        <div class="rc-packages" class:rc-packages--single={section.packages.length === 1}>
          {#each section.packages as pkg, i (i)}
            {@const href = orderHref(section, pkg)}
            <article class="rc-pkg">
              <div class="rc-pkg__top">
                {#if pkg.name !== section.title}<h3 class="rc-pkg__name">{pkg.name}</h3>{/if}
                <p class="rc-price">
                  {#if pkg.priceIdr > 0}
                    <span class="rc-price__idr">{idr(pkg.priceIdr)}</span>
                    {#if pkg.unit}<span class="rc-price__unit">{pkg.unit}</span>{/if}
                    {#if pkg.priceUsd}<span class="rc-price__usd">{usd(pkg.priceUsd)}</span>{/if}
                  {:else}
                    <span class="rc-price__idr rc-price__idr--ask">Hubungi kami</span>
                  {/if}
                </p>
              </div>
              {#if pkg.features.length}
                <ul class="rc-features">
                  {#each pkg.features as feature, f (f)}
                    <li><i class="bi bi-check2" aria-hidden="true"></i><span>{feature}</span></li>
                  {/each}
                </ul>
              {/if}
              {#if href}
                <a class="theme-btn {section.featured ? 'theme-btn--primary' : 'theme-btn--dark'} rc-order" {href} target={whatsapp ? '_blank' : undefined} rel={whatsapp ? 'noopener' : undefined}>
                  <i class="bi {whatsapp ? 'bi-whatsapp' : 'bi-envelope'}" aria-hidden="true"></i> Pesan paket ini<span class="visually-hidden">: {packageLabel(section, pkg)}</span>
                </a>
              {/if}
            </article>
          {/each}
        </div>

        {#if section.note || section.examples.length}
          <div class="rc-note">
            {#if section.note}
              {#each section.note.split(/\n{2,}/) as paragraph, i (i)}<p>{paragraph}</p>{/each}
            {/if}
            {#if section.examples.length}
              <ul class="chip-row chip-row--wrap rc-examples" aria-label="Contoh {section.title}">
                {#each section.examples as example, i (i)}
                  <li>
                    <a href={example.url} target="_blank" rel="noopener">
                      <i class="bi {isInstagram(example.url) ? 'bi-instagram' : 'bi-link-45deg'}" aria-hidden="true"></i>
                      <span>{exampleLabel(example.url, example.label, i)}</span>
                      <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                    </a>
                  </li>
                {/each}
              </ul>
            {/if}
          </div>
        {/if}
      </section>
    {/each}
  </div>

  {#if generalHref || mailHref}
    <section class="rc-closing" aria-labelledby="rc-closing-title">
      <div>
        <h2 id="rc-closing-title">Siap berkolaborasi?</h2>
        {#if rc.closing}<p>{rc.closing}</p>{/if}
      </div>
      <div class="rc-actions">
        {#if generalHref}<a class="theme-btn theme-btn--dark" href={generalHref} target="_blank" rel="noopener"><i class="bi bi-whatsapp" aria-hidden="true"></i> WhatsApp</a>{/if}
        {#if mailHref}<a class="theme-btn theme-btn--surface" href={mailHref}><i class="bi bi-envelope" aria-hidden="true"></i> Email</a>{/if}
      </div>
    </section>
  {/if}
</div>

<style>
  .rc {
    --rc-primary: var(--site-primary, #f1ff32);
    --rc-dark: var(--site-dark, #111111);
    --rc-glow: var(--site-accent-glow, var(--rc-primary));
    --rc-text: #1a1a1a;
    --rc-body: #374151;
    --rc-muted: #6b7280;
    --rc-line: #e5e7eb;
  }

  .rc-hero {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: clamp(1.75rem, 4vw, 3.5rem);
    align-items: center;
    padding: clamp(1.5rem, 4vw, 3rem);
    border-radius: 28px;
    color: #ffffff;
    background:
      radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--rc-glow) 50%, transparent), transparent 30%),
      linear-gradient(140deg, color-mix(in srgb, var(--rc-dark) 96%, #000), color-mix(in srgb, var(--rc-dark) 78%, #fff));
  }
  .rc-hero a:focus-visible,
  .rc-section--featured a:focus-visible { outline-color: #ffffff; }

  .rc-hero h1 { margin: 0; color: #ffffff; font-size: clamp(2rem, 4vw, 3rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; text-wrap: balance; overflow-wrap: anywhere; }
  .rc-hero__intro { max-width: 52ch; margin: 1rem 0 0; color: rgb(255 255 255 / 82%); font-size: 1.0625rem; line-height: 1.65; }

  .rc-actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1.5rem; }
  .rc-mail { overflow-wrap: anywhere; }

  .rc-insight dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem 1.5rem; margin: 0; }
  .rc-stat { display: flex; flex-direction: column; padding-top: 0.9rem; border-top: 1px solid rgb(255 255 255 / 24%); }
  .rc-stat dt { order: 2; color: rgb(255 255 255 / 80%); font-size: 0.8125rem; font-weight: 600; }
  .rc-stat dd { margin: 0 0 0.25rem; color: #ffffff; font-size: clamp(1.5rem, 2.6vw, 2.2rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .rc-stat .rc-stat__hint { order: 3; margin: 0.35rem 0 0; color: var(--rc-primary); font-size: 0.75rem; font-weight: 700; letter-spacing: 0; line-height: 1.35; }
  .rc-insight__caption { margin: 1.25rem 0 0; color: rgb(255 255 255 / 76%); font-size: 0.8125rem; line-height: 1.5; }

  .rc-nav { position: sticky; top: var(--site-header-h, 94px); z-index: 5; margin-top: 1.25rem; padding: 0.35rem 0; background: color-mix(in srgb, #fff 92%, transparent); backdrop-filter: blur(8px); }
  .rc-nav__list { margin: 0 -4px; }
  .rc-nav__featured,
  .rc-nav__featured:hover { border-color: transparent; background: var(--rc-dark); color: #ffffff; }
  .rc-nav__featured i { color: var(--rc-primary); }

  .rc-sections { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.75rem; margin-top: 1.5rem; }
  /* Anchors land below the site header and the section nav. */
  .rc-section { min-width: 0; scroll-margin-top: 4rem; }
  .rc-section h2 { margin: 0; color: var(--rc-text); font-size: clamp(1.4rem, 2.6vw, 1.9rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1.15; }
  .rc-section__meta { margin: 0.4rem 0 0; color: var(--rc-muted); font-size: 0.9375rem; }

  .rc-packages { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 0.75rem; margin-top: 1.1rem; }
  .rc-pkg { display: flex; flex-direction: column; gap: 0.9rem; min-width: 0; padding: 1.25rem; border: 1px solid var(--rc-line); border-radius: 12px; background: #ffffff; }
  .rc-pkg__top { display: grid; gap: 0.4rem; }
  .rc-pkg__name { margin: 0; color: var(--rc-text); font-size: 1rem; font-weight: 700; }

  .rc-price { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.5rem; margin: 0; }
  .rc-price__idr { color: var(--rc-text); font-size: clamp(1.6rem, 3vw, 2.1rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums; }
  .rc-price__idr--ask { font-size: 1.25rem; letter-spacing: -0.02em; }
  .rc-price__unit { color: var(--rc-muted); font-weight: 700; }
  .rc-price__usd { padding: 0.15rem 0.5rem; border: 1px solid var(--rc-line); border-radius: 999px; color: var(--rc-muted); font-size: 0.8125rem; font-weight: 700; font-variant-numeric: tabular-nums; }

  .rc-features { display: grid; gap: 0.45rem; margin: 0; padding: 0; list-style: none; color: var(--rc-body); font-size: 0.9375rem; line-height: 1.5; }
  .rc-features li { display: flex; gap: 0.5rem; }
  .rc-features i { flex: none; margin-top: 0.1rem; font-size: 1rem; }
  .rc-order { align-self: flex-start; margin-top: auto; }

  /* One package on its own reads as a row: price on the left, button on the right, contents below. */
  .rc-packages--single .rc-pkg { flex-flow: row wrap; align-items: center; justify-content: space-between; column-gap: 1.5rem; }
  .rc-packages--single .rc-features { flex-basis: 100%; order: 3; }
  .rc-packages--single .rc-order { align-self: center; margin-top: 0; }

  .rc-note { margin-top: 0.75rem; padding: 1rem 1.25rem; border: 1px solid color-mix(in srgb, var(--rc-primary) 32%, transparent); border-radius: 12px; background: color-mix(in srgb, var(--rc-primary) 9%, #fff); color: var(--rc-body); font-size: 0.9375rem; line-height: 1.65; }
  .rc-note p { max-width: 75ch; margin: 0 0 0.6rem; }
  .rc-note p:last-child { margin-bottom: 0; }
  .rc-examples { margin-top: 0.75rem; }
  .rc-examples:first-child { margin-top: 0; }
  /* One long label must not widen the page. */
  .rc-examples li { min-width: 0; max-width: 100%; }
  .rc-examples a { max-width: 100%; }
  .rc-examples span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }

  /* Partnership bundles: the dark panel is what the page builds up to. */
  .rc-section--featured {
    --rc-text: #ffffff;
    --rc-body: rgb(255 255 255 / 88%);
    --rc-muted: rgb(255 255 255 / 76%);
    --rc-line: rgb(255 255 255 / 22%);
    padding: clamp(1.25rem, 3vw, 2rem);
    border-radius: 18px;
    background:
      radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--rc-glow) 34%, transparent), transparent 32%),
      var(--rc-dark);
  }
  .rc-section--featured .rc-pkg,
  .rc-section--featured .rc-note { padding: 1.25rem 0 0; border-width: 1px 0 0; border-color: var(--rc-line); border-radius: 0; background: none; }
  .rc-section--featured .rc-note { margin-top: 1.25rem; }
  .rc-section--featured .rc-features i { color: var(--rc-primary); }

  @media (min-width: 768px) {
    .rc-section--featured .rc-features { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 1.5rem; }
  }

  .rc-closing { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem 2rem; margin-top: 2.75rem; padding: clamp(1.5rem, 4vw, 2.25rem); border-radius: 18px; background: var(--rc-primary); color: var(--site-primary-contrast, #111111); }
  .rc-closing h2 { margin: 0; color: inherit; font-size: clamp(1.4rem, 2.6vw, 1.9rem); font-weight: 800; letter-spacing: -0.03em; }
  .rc-closing p { max-width: 60ch; margin: 0.35rem 0 0; line-height: 1.6; }
  .rc-closing .rc-actions { margin-top: 0; }

  @media (max-width: 991px) {
    .rc-hero { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 767px) {
    .rc-hero { border-radius: 20px; }
  }
  @media (max-width: 575px) {
    .rc-insight dl { gap: 1rem 0.75rem; }
    .rc-stat dd:not(.rc-stat__hint) { font-size: clamp(1.1rem, 5vw, 1.5rem); overflow-wrap: normal; white-space: nowrap; }
    .rc-packages--single .rc-pkg { flex-flow: column nowrap; align-items: stretch; }
    .rc-packages--single .rc-features { flex-basis: auto; }
    .rc-packages--single .rc-order { align-self: flex-start; }
    .rc-actions a { flex: 1 1 auto; }
  }
</style>
