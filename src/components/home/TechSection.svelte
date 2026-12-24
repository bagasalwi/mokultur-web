<script lang="ts">
  import { imgSrcset, imgUrl } from '$lib/img';
  import type { ArticleListItem } from '$lib/api';
  import { timeAgo, imgFallback } from '$lib/format';
  import ArticleCard from '$components/common/ArticleCard.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import ChannelTitle from '$components/ui/ChannelTitle.svelte';
  import NewsroomBlock from '$components/home/NewsroomBlock.svelte';

  export let articles: ArticleListItem[] = [];
  export let style: string = 'immersive';
  export let title = 'Teknologi';
  export let description = 'Berita dan ulasan seputar teknologi terkini.';
  export let categorySlug = 'tech';
  /** Icon beside the title of the two panel layouts. */
  export let icon = 'bi-cpu';
  /** Seputar Otaku theme only (see ChannelTitle): the boxed word, and the word before a one-word title. */
  export let titleLead: string | null = null;
  export let titleMark: string | null = null;

  $: lead = articles[0] ?? null;
  $: supporting = articles.slice(1, 5);
  $: headingId = `home-section-${categorySlug}`;
  // Any other style is the dark panel.
  $: light = style === 'magazine';
</script>

{#if articles.length > 0}
  {#if style === 'standard'}
    <section class="section-md article-list-big--standard" aria-labelledby={headingId}>
      <div class="container-xl">
        <SectionHead {title} lead={titleLead} mark={titleMark} sub={description || null} {headingId}>
          <a slot="action" href="/category/{categorySlug}" class="theme-btn theme-btn--see-all theme-btn--sm flex-shrink-0">
            Lihat Semua <i class="bi bi-arrow-right" aria-hidden="true"></i>
          </a>
        </SectionHead>

        <div class="article-scroll-grid">
          {#each articles as item (item.id)}
            <ArticleCard
              id={item.id}
              slug={item.slug}
              title={item.title}
              image={item.image}
              publishDate={item.publishDate}
              format={item.format}
              photoCount={item.photoCount ?? 0}
              categoryName={item.category?.name ?? null}
            />
          {/each}
        </div>
      </div>
    </section>

  {:else if style === 'newsroom'}
    <!-- Newsroom: a light news-desk block. Lead story beside a tight list of
         four, headed like every other homepage section. -->
    <section class="newsroom" aria-labelledby={headingId}>
      <div class="container-xl">
        <SectionHead {title} lead={titleLead} mark={titleMark} sub={description || null} {headingId}>
          <a slot="action" href="/category/{categorySlug}" class="theme-btn theme-btn--see-all theme-btn--sm flex-shrink-0">
            Lihat Semua <i class="bi bi-arrow-right" aria-hidden="true"></i>
          </a>
        </SectionHead>

        <NewsroomBlock {articles} />
      </div>
    </section>

  {:else}
    <section
      class="section-md"
      class:article-list-big--magazine={light}
      class:article-list-big--immersive={!light}
      aria-labelledby={headingId}
    >
      <div class="container-xl">
        <div class="article-list-big__header d-flex align-items-end justify-content-between mb-4">
          <div>
            <h2 id={headingId} class="article-list-big__eyebrow"><i class="bi {icon} me-1" aria-hidden="true"></i><ChannelTitle {title} lead={titleLead} mark={titleMark} /></h2>
            {#if description}
              <p class="article-list-big__description small mb-0" class:text-muted={light}>{description}</p>
            {/if}
          </div>
          <a href="/category/{categorySlug}" class="theme-btn theme-btn--see-all theme-btn--sm flex-shrink-0 ms-3" class:theme-btn--on-dark={!light}>
            Lihat Semua <i class="bi bi-arrow-right" aria-hidden="true"></i>
          </a>
        </div>

        {#if lead}
          <div class="article-list-big__layout">
            <a href="/article/{lead.id}/{lead.slug}" class="article-list-big__lead text-decoration-none">
              <div class="article-list-big__lead-media">
                <img src={imgUrl(lead.image, 768) ?? '/images/noimage.png'} srcset={imgSrcset(lead.image, 560)} sizes="(max-width: 991px) 100vw, 560px" alt="" loading="lazy" decoding="async" on:error={imgFallback} />
              </div>
              <div class="article-list-big__lead-body">
                {#if lead.category}
                  <span class="badge badge-main">{lead.category.name}</span>
                {/if}
                <h3>{lead.title}</h3>
                {#if lead.description}
                  <p>{lead.description}</p>
                {/if}
                <small>{#if lead.format === 'photo-story'}Photo Story · {lead.photoCount} foto{' · '}{/if}{timeAgo(lead.publishDate)}</small>
              </div>
            </a>

            <div class="article-list-big__supporting">
              {#each supporting as item (item.id)}
                <a href="/article/{item.id}/{item.slug}" class="article-list-big__item text-decoration-none">
                  <div class="article-list-big__item-media">
                    <img src={imgUrl(item.image, 480) ?? '/images/noimage.png'} srcset={imgSrcset(item.image, 320)} sizes="(max-width: 575px) 74vw, 320px" alt="" loading="lazy" decoding="async" on:error={imgFallback} />
                  </div>
                  <div class="article-list-big__item-body">
                    {#if item.category}
                      <span class="badge badge-main">{item.category.name}</span>
                    {/if}
                    <h3>{item.title}</h3>
                    <small>{#if item.format === 'photo-story'}Photo Story · {item.photoCount} foto{' · '}{/if}{timeAgo(item.publishDate)}</small>
                  </div>
                </a>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    </section>
  {/if}
{/if}

<style>
  .newsroom { padding: 2rem 0; }
  @media (max-width: 575px) { .newsroom { padding: 1.5rem 0; } }

  .article-list-big--standard { background-color: #fafafa; }

  .article-list-big--immersive {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    color: #ffffff;
    background: linear-gradient(135deg, color-mix(in srgb, var(--site-dark, #0a0a0a) 96%, #05070b) 0%, #0b1017 52%, #101827 100%);
  }
  .article-list-big--immersive::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background:
      linear-gradient(120deg, color-mix(in srgb, var(--site-accent-glow, #f1ff32) 18%, transparent), transparent 34%),
      linear-gradient(300deg, rgba(34, 211, 238, 0.12), transparent 38%);
  }
  .article-list-big--magazine {
    background:
      linear-gradient(90deg, rgba(15, 23, 42, 0.04) 1px, transparent 1px),
      linear-gradient(#f8fafc, #ffffff);
    background-size: 56px 56px, auto;
  }

  .article-list-big__eyebrow {
    display: inline-flex;
    align-items: center;
    margin: 0 0 0.35rem;
    padding: 0.25rem 0.55rem;
    border: 1px solid transparent;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 800;
    line-height: 1.6;
    text-transform: uppercase;
  }
  .article-list-big--magazine .article-list-big__eyebrow { background: var(--site-dark, #111111); color: #ffffff; }
  .article-list-big--immersive .article-list-big__eyebrow {
    border-color: color-mix(in srgb, var(--site-accent-glow, #f1ff32) 35%, transparent);
    background: color-mix(in srgb, var(--site-accent-glow, #f1ff32) 10%, transparent);
    color: var(--site-primary, #f1ff32);
  }
  .article-list-big__description { max-width: 48rem; }
  .article-list-big--immersive .article-list-big__description { color: rgba(255, 255, 255, 0.72); }

  .article-list-big__layout {
    display: grid;
    grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.92fr);
    gap: 1rem;
  }
  .article-list-big__lead,
  .article-list-big__item {
    display: grid;
    overflow: hidden;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    background: #ffffff;
    color: inherit;
    transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1);
  }
  .article-list-big__lead { min-height: 100%; }
  .article-list-big--immersive .article-list-big__lead,
  .article-list-big--immersive .article-list-big__item {
    border-color: color-mix(in srgb, var(--site-accent-glow, #f1ff32) 18%, transparent);
    background: rgba(255, 255, 255, 0.08);
    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.26);
  }
  .article-list-big__lead:focus-visible,
  .article-list-big__item:focus-visible { outline: 3px solid var(--site-dark, #111111); outline-offset: 2px; }
  .article-list-big--immersive .article-list-big__lead:focus-visible,
  .article-list-big--immersive .article-list-big__item:focus-visible { outline-color: #ffffff; }

  .article-list-big__lead-media,
  .article-list-big__item-media { position: relative; overflow: hidden; background: #111827; }
  .article-list-big__lead-media { min-height: 360px; }
  .article-list-big__item-media { aspect-ratio: 16 / 10; }
  .article-list-big__layout img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 240ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .article-list-big__supporting { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
  .article-list-big__lead-body { display: grid; gap: 0.45rem; padding: 1.15rem 1.25rem 1.25rem; }
  .article-list-big__item-body { display: grid; align-content: start; gap: 0.3rem; padding: 0.8rem; }
  .article-list-big__layout .badge-main { justify-self: start; font-size: 0.75rem; }
  .article-list-big__layout h3 { margin: 0; color: var(--site-dark, #111111); font-weight: 800; }
  .article-list-big__layout p { margin: 0; color: #4b5563; font-size: 0.95rem; line-height: 1.65; }
  .article-list-big__layout small { color: #6b7280; font-size: 0.75rem; }
  .article-list-big--immersive .article-list-big__layout h3 { color: #ffffff; }
  .article-list-big--immersive .article-list-big__layout p,
  .article-list-big--immersive .article-list-big__layout small { color: rgba(255, 255, 255, 0.72); }
  .article-list-big__lead-body h3 { font-size: clamp(1.45rem, 3vw, 2.3rem); letter-spacing: -0.03em; line-height: 1.1; }
  .article-list-big--magazine .article-list-big__lead-body h3 { font-family: Georgia, 'Times New Roman', serif; font-weight: 700; }
  .article-list-big__item-body h3 {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 0.875rem;
    line-height: 1.35;
  }

  @media (hover: hover) {
    .article-list-big__lead:hover,
    .article-list-big__item:hover { transform: translateY(-2px); }
    .article-list-big__lead:hover img,
    .article-list-big__item:hover img { transform: scale(1.03); }
  }
  @media (prefers-reduced-motion: reduce) {
    .article-list-big__lead,
    .article-list-big__item,
    .article-list-big__layout img { transition: none; }
  }
  @media (max-width: 991px) {
    .article-list-big__layout { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 575px) {
    .article-list-big__lead-media { min-height: 0; aspect-ratio: 16 / 10; }
    /* The padding keeps the focus outline inside the scroller. */
    .article-list-big__supporting {
      display: flex;
      gap: 0.75rem;
      margin: 0 -5px;
      padding: 5px;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scroll-padding-inline: 5px;
      scrollbar-width: none;
    }
    .article-list-big__supporting::-webkit-scrollbar { display: none; }
    .article-list-big__item { flex: 0 0 74%; scroll-snap-align: start; }
  }
</style>
