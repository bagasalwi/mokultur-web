<script lang="ts">
  import { imgSrcset, imgUrl } from '$lib/img';
  import type { ArticleListItem } from '$lib/api';
  import HeroCinematic from './HeroCinematic.svelte';
  import { timeAgo, imgFallback as onErr } from '$lib/format';

  export let articles: ArticleListItem[] = [];
  export let type: string = 'cinematic';

  const TYPES = ['cinematic', 'split', 'ticker', 'masthead', 'top-stories', 'editorial-grid', 'spotlight-stack'];
  $: variant = TYPES.includes(type) ? type : 'cinematic';

  $: main = articles[0] ?? null;
  $: rest = articles.slice(1);

  const img = (a: ArticleListItem) => a.image ?? '/images/noimage.png';
  const href = (a: ArticleListItem) => `/article/${a.id}/${a.slug}`;
</script>

{#if variant === 'cinematic'}
  <HeroCinematic {articles} />

{:else if variant === 'ticker'}
  <section class="home-collab-card anime-hero-full">
    <div class="container-fluid container-xl section-sm px-3 px-md-4">
      <div class="hero-ticker__grid">
        {#each articles.slice(0, 6) as a (a.id)}
          <a href={href(a)} class="hero-ticker__item text-decoration-none">
            <div class="hero-ticker__thumb"><img src={imgUrl(img(a), 320)} srcset={imgSrcset(img(a), 220)} sizes="(max-width: 575px) 50vw, (max-width: 991px) 33vw, 220px" alt="" loading="eager" on:error={onErr} /></div>
            <div class="hero-ticker__body">
              {#if a.category}<span class="badge badge-main hero-ticker__badge">{a.category.name}</span>{/if}
              <h2 class="hero-ticker__title mb-0">{a.title}</h2>
              <span class="hero-ticker__meta">{timeAgo(a.publishDate)}</span>
            </div>
          </a>
        {/each}
      </div>
    </div>
  </section>

{:else if variant === 'masthead'}
  <section class="home-collab-card anime-hero-full">
    <div class="container-fluid container-xl section-sm px-3 px-md-4">
      {#if main}
        <div class="hero-masthead">
          <a href={href(main)} class="hero-masthead__main text-decoration-none">
            {#if main.category}<span class="badge badge-main mb-3">{main.category.name}</span>{/if}
            <h2 class="hero-masthead__title">{main.title}</h2>
            {#if main.description}<p class="hero-masthead__description">{main.description}</p>{/if}
            <span class="hero-masthead__meta">{timeAgo(main.publishDate)}</span>
          </a>
          <div class="hero-masthead__media"><img src={imgUrl(img(main), 1080)} srcset={imgSrcset(img(main), 760)} sizes="(max-width: 991px) 100vw, 760px" alt="" loading="eager" fetchpriority="high" on:error={onErr} /></div>
          {#if rest.length}
            <div class="hero-masthead__rail">
              {#each rest.slice(0, 3) as a (a.id)}
                <a href={href(a)} class="hero-masthead__rail-item text-decoration-none">
                  <span>{a.category?.name ?? ''}</span>
                  <h3 class="fs-6 lh-1 mb-0"><strong>{a.title}</strong></h3>
                </a>
              {/each}
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </section>

{:else if variant === 'top-stories'}
  <section class="home-collab-card anime-hero-full">
    <div class="container-fluid container-xl section-sm px-3 px-md-4">
      {#if main}
        <div class="hero-top-stories">
          <a href={href(main)} class="hero-top-stories__main text-decoration-none">
            <img src={imgUrl(img(main), 1080)} srcset={imgSrcset(img(main), 800)} sizes="(max-width: 991px) 100vw, 800px" alt="" loading="eager" fetchpriority="high" on:error={onErr} />
            <div class="hero-top-stories__body">
              {#if main.category}<span class="badge badge-main">{main.category.name}</span>{/if}
              <h2 class="hero-top-stories__title">{main.title}</h2>
              {#if main.description}<p class="hero-top-stories__description">{main.description}</p>{/if}
              <span class="hero-top-stories__meta">{timeAgo(main.publishDate)}</span>
            </div>
          </a>
          {#if rest.length}
            <ul class="hero-top-stories__rail">
              {#each rest.slice(0, 4) as a (a.id)}
                <li>
                  <a href={href(a)} class="hero-top-stories__rail-item text-decoration-none">
                    <span class="hero-top-stories__thumb"><img src={imgUrl(img(a), 320)} srcset={imgSrcset(img(a), 152)} sizes="152px" alt="" loading="eager" on:error={onErr} /></span>
                    <div class="hero-top-stories__rail-body">
                      {#if a.category}<span class="hero-top-stories__rail-cat">{a.category.name}</span>{/if}
                      <h3 class="hero-top-stories__rail-title">{a.title}</h3>
                      <span class="hero-top-stories__rail-meta">{timeAgo(a.publishDate)}</span>
                    </div>
                  </a>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/if}
    </div>
  </section>

{:else if variant === 'editorial-grid'}
  <section class="home-collab-card anime-hero-full">
    <div class="container-fluid container-xl section-sm px-3 px-md-4">
      <div class="hero-editorial-grid">
        {#if main}
          <a href={href(main)} class="hero-editorial-grid__lead text-decoration-none">
            <img src={imgUrl(img(main), 1080)} srcset={imgSrcset(img(main), 760)} sizes="(max-width: 991px) 100vw, 760px" alt="" loading="eager" fetchpriority="high" on:error={onErr} />
            <div>
              {#if main.category}<span class="badge badge-main mb-2">{main.category.name}</span>{/if}
              <h2>{main.title}</h2>
              {#if main.description}<p>{main.description}</p>{/if}
            </div>
          </a>
        {/if}
        {#each rest.slice(0, 4) as a (a.id)}
          <a href={href(a)} class="hero-editorial-grid__card text-decoration-none">
            <img src={imgUrl(img(a), 480)} srcset={imgSrcset(img(a), 300)} sizes="(max-width: 767px) 72vw, 300px" alt="" loading="lazy" on:error={onErr} />
            <div>
              {#if a.category}<span class="badge badge-main mb-2">{a.category.name}</span>{/if}
              <h3 class="fs-6 lh-1 mb-0"><strong>{a.title}</strong></h3>
            </div>
          </a>
        {/each}
      </div>
    </div>
  </section>

{:else if variant === 'spotlight-stack'}
  <section class="home-collab-card anime-hero-full">
    <div class="container-fluid container-xl section-sm px-3 px-md-4">
      <div class="hero-spotlight-stack">
        {#if main}
          <a href={href(main)} class="hero-spotlight-stack__feature text-decoration-none">
            <img src={imgUrl(img(main), 1080)} srcset={imgSrcset(img(main), 760)} sizes="(max-width: 991px) 100vw, 760px" alt="" loading="eager" fetchpriority="high" on:error={onErr} />
            <div class="hero-spotlight-stack__feature-copy">
              {#if main.category}<span class="badge badge-main mb-2">{main.category.name}</span>{/if}
              <h2>{main.title}</h2>
              {#if main.description}<p>{main.description}</p>{/if}
            </div>
          </a>
        {/if}
        <div class="hero-spotlight-stack__list">
          {#each rest.slice(0, 5) as a, i (a.id)}
            <a href={href(a)} class="hero-spotlight-stack__item text-decoration-none">
              <span>{String(i + 1).padStart(2, '0')}</span>
              <h3 class="fs-6 lh-1 mb-0"><strong>{a.title}</strong></h3>
            </a>
          {/each}
        </div>
      </div>
    </div>
  </section>

{:else}
  <!-- split: reuse cinematic (same headline + 4-up grid) -->
  <HeroCinematic {articles} />
{/if}
