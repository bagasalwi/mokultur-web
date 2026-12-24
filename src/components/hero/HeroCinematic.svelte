<script lang="ts">
  import type { ArticleListItem } from '$lib/api';
  import { timeAgo, imgFallback } from '$lib/format';
  import { imgSrcset, imgUrl } from '$lib/img';

  export let articles: ArticleListItem[] = [];

  $: main = articles[0] ?? null;
  $: secondaries = articles.slice(1, 5);

  const img = (a: ArticleListItem) => a.image ?? '/images/noimage.png';
</script>

<section class="home-collab-card anime-hero-full">
  <div class="container-fluid container-xl section-sm px-3 px-md-4">

    {#if main}
      <a href="/article/{main.id}/{main.slug}" class="hero-cinematic__main text-decoration-none">
        <div class="hero-cinematic__bg">
          <img src={imgUrl(img(main), 1080)} srcset={imgSrcset(img(main), 1296)} sizes="(max-width: 1295px) 100vw, 1296px" alt="" loading="eager" fetchpriority="high" on:error={imgFallback} />
          <div class="hero-cinematic__overlay">
            <div class="hero-cinematic__content">
              {#if main.category}
                <span class="badge badge-main mb-2">{main.category.name}</span>
              {/if}
              <h2 class="hero-cinematic__title">{main.title}</h2>
              <span class="hero-cinematic__meta">
                <i class="bi bi-clock me-1" aria-hidden="true"></i>{timeAgo(main.publishDate)}
              </span>
            </div>
          </div>
        </div>
      </a>
    {/if}

    {#if secondaries.length > 0}
      <div class="row g-2 mt-2">
        {#each secondaries as article (article.id)}
          <div class="col-6 col-md-3">
            <a href="/article/{article.id}/{article.slug}" class="hero-cinematic__side text-decoration-none">
              <div class="hero-cinematic__side-bg">
                <img src={imgUrl(img(article), 480)} srcset={imgSrcset(img(article), 320)} sizes="(max-width: 767px) 50vw, 320px" alt="" loading="eager" on:error={imgFallback} />
                <div class="hero-cinematic__side-overlay">
                  {#if article.category}
                    <span class="badge badge-main hero-cinematic__badge">{article.category.name}</span>
                  {/if}
                  <h3 class="hero-cinematic__side-title mb-0">{article.title}</h3>
                </div>
              </div>
            </a>
          </div>
        {/each}
      </div>
    {/if}

  </div>
</section>

<style>
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
