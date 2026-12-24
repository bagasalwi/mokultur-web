<script lang="ts">
  import type { TalentReel } from '$lib/api';
  import { clip, imgFallback } from '$lib/format';
  import { imgSrcset, imgUrl } from '$lib/img';

  export let reel: TalentReel;

  // Without a title of its own a reel carries its whole Instagram caption.
  $: title = reel.title ? clip(reel.title, 90) : null;
</script>

<a class="reel" href={reel.url} target="_blank" rel="noopener">
  <div class="reel__thumb">
    {#if reel.thumbnail}
      <img
        src={imgUrl(reel.thumbnail, 420)}
        srcset={imgSrcset(reel.thumbnail, 210)}
        sizes="210px"
        alt={title ? '' : 'Reels kolaborasi'}
        width="210"
        height="373"
        loading="lazy"
        decoding="async"
        on:error={imgFallback}
      />
    {:else}
      <!-- Instagram only exposes an account's twelve newest posts, so an older collab may have no frame. -->
      <span class="reel__placeholder"><i class="bi bi-instagram" aria-hidden="true"></i> Lihat di Instagram</span>
    {/if}
  </div>

  {#if title}<p class="reel__title">{title}</p>{/if}
  <span class="visually-hidden">(membuka Instagram)</span>
</a>

<style>
  /* The rail takes the card width from here, so two reels and twelve look the same. */
  .reel { display: block; width: 210px; color: inherit; text-decoration: none; }

  .reel__thumb { position: relative; overflow: hidden; aspect-ratio: 9 / 16; border-radius: 12px; background: #e5e7eb; }
  .reel__thumb img { width: 100%; height: 100%; object-fit: cover; transition: transform 250ms ease; }
  .reel:hover .reel__thumb img { transform: scale(1.04); }

  .reel__placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    width: 100%;
    height: 100%;
    padding: 0.75rem;
    background: #111827;
    color: #ffffff;
    font-size: 0.8125rem;
    font-weight: 700;
    text-align: center;
  }
  .reel__placeholder i { font-size: 1.6rem; }

  .reel__title {
    display: -webkit-box;
    overflow: hidden;
    margin: 0.55rem 0 0;
    font-size: 0.9375rem;
    font-weight: 800;
    line-height: 1.3;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
</style>
