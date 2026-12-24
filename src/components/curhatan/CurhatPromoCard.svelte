<script lang="ts">
  import { onMount } from 'svelte';
  import type { CurhatanItem } from '$lib/api';
  import { clip } from '$lib/format';

  export let curhatan: CurhatanItem[] = [];
  export let siteName = 'Mokultur';

  let activeIdx = 0;
  let timer: ReturnType<typeof setInterval> | null = null;

  $: quotes = curhatan.filter((item) => item.curhatan?.trim());
  $: if (activeIdx >= quotes.length) activeIdx = 0;

  function start() {
    if (quotes.length < 2 || timer) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(() => {
      activeIdx = (activeIdx + 1) % quotes.length;
    }, 4500);
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  onMount(() => {
    start();
    return stop;
  });
</script>

<section class="curhat-promo" aria-labelledby="curhat-promo-title" on:mouseenter={stop} on:focusin={stop}>
  <div class="curhat-promo__inner">
    <div class="curhat-promo__head">
      <span class="badge badge-main">Curhatan</span>
    </div>

    <h2 class="curhat-promo__title" id="curhat-promo-title">Lagi pengen cerita?</h2>
    <p class="curhat-promo__desc">Cerita jujurmu, dibaca komunitas {siteName}.</p>

    {#if quotes.length > 0}
      <div class="curhat-promo__preview">
        {#each quotes as item, i (item.id)}
          <blockquote class="curhat-promo__quote" class:is-active={i === activeIdx} aria-hidden={i === activeIdx ? undefined : 'true'}>
            <span class="curhat-promo__quote-mark" aria-hidden="true">&ldquo;</span>
            <p>{clip(item.curhatan, 110)}</p>
            <cite>{item.curhatanDari}</cite>
          </blockquote>
        {/each}
      </div>
    {/if}

    <div class="curhat-promo__chips">
      <span><i class="bi bi-incognito" aria-hidden="true"></i> Anonim</span>
      <span><i class="bi bi-shield-check" aria-hidden="true"></i> Aman</span>
      <span><i class="bi bi-chat-heart" aria-hidden="true"></i> Komunitas</span>
    </div>

    <div class="curhat-promo__actions">
      <a href="/curhatan#submitCurhat" class="theme-btn theme-btn--primary curhat-promo__cta">
        <i class="bi bi-pencil" aria-hidden="true"></i> Tulis sekarang
      </a>
      <a href="/curhatan" class="theme-btn theme-btn--see-all theme-btn--on-dark curhat-promo__cta-ghost">
        Lihat semua <i class="bi bi-arrow-right" aria-hidden="true"></i>
      </a>
    </div>
  </div>
</section>
