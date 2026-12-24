<script lang="ts" context="module">
  /**
   * Inline colours for one post. Posts come in any colour, so the text is white
   * where white reaches 4.5:1 and black everywhere else. The translucent grounds
   * lean away from the text colour, which keeps the labels on them readable too.
   */
  export function curhatColors(color: string | null | undefined): string {
    const hex = /^#[0-9a-f]{6}$/i.test(color ?? '') ? (color as string) : '#411530';
    const [r, g, b] = [1, 3, 5].map((at) => {
      const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const white = 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.5;
    const veil = white ? '0, 0, 0' : '255, 255, 255';
    return [
      `--curhat-card-bg: ${hex}`,
      `--curhat-card-ink: ${white ? '#ffffff' : '#000000'}`,
      `--curhat-card-veil: rgba(${veil}, 0.24)`,
      `--curhat-card-veil-strong: rgba(${veil}, 0.4)`,
    ].join('; ');
  }
</script>

<script lang="ts">
  import { PUBLIC_API_URL } from '$env/static/public';
  import type { CurhatanItem } from '$lib/api';
  import { curhatPath } from '$lib/curhat';
  import { imgSrcset, imgUrl } from '$lib/img';

  export let item: CurhatanItem;
  export let excerptLimit = 240;
  export let showUpvote = true;

  let likes = item.like;
  let voted = false;
  let likeError = '';

  $: excerpt = shorten(item.curhatan, excerptLimit);
  $: initial = ([...(item.curhatanDari ?? '').trim()][0] ?? '?').toUpperCase();

  /** Cuts at a word and keeps the writer's line breaks. */
  function shorten(text: string, max: number): string {
    const clean = text.trim();
    if (clean.length <= max) return clean;
    const head = clean.slice(0, max - 1);
    const space = head.search(/\s\S*$/);
    return `${(space > max * 0.6 ? head.slice(0, space) : head).replace(/[\s.,;:!?-]+$/, '')}…`;
  }

  async function like() {
    if (voted) return;
    const before = likes;
    voted = true;
    likes += 1;
    likeError = '';
    try {
      const res = await fetch(`${PUBLIC_API_URL}/api/curhatan/${item.id}/upvote`, { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: { likes?: number } = await res.json();
      likes = json.likes || likes;
    } catch {
      voted = false;
      likes = before;
      likeError = 'Suka belum tersimpan. Coba lagi sebentar lagi.';
    }
  }
</script>

<article class="curhat-card" style={curhatColors(item.cardColor)}>
  {#if item.gambar}
    <div class="curhat-card__media">
      <img
        src={imgUrl(item.gambar, 480)}
        srcset={imgSrcset(item.gambar, 320)}
        sizes="(max-width: 419px) 100vw, (max-width: 767px) 50vw, 320px"
        alt=""
        loading="lazy"
        decoding="async"
      />
    </div>
  {/if}

  <div class="curhat-card__body">
    <span class="curhat-card__eyebrow">
      <i class="bi {item.userId ? 'bi-patch-check-fill' : 'bi-incognito'}" aria-hidden="true"></i>
      {item.userId ? 'Punya akun' : 'Anonim'}
    </span>

    <p class="curhat-card__text"><a href={curhatPath(item)} class="curhat-card__link">{excerpt}</a></p>

    <div class="curhat-card__footer">
      <span class="curhat-card__author">
        <span class="curhat-card__avatar" class:is-member={Boolean(item.userId)} aria-hidden="true">
          {#if item.userId}<i class="bi bi-patch-check-fill"></i>{:else}{initial}{/if}
        </span>
        <span class="curhat-card__name">{item.curhatanDari}</span>
      </span>

      {#if showUpvote}
        <button
          type="button"
          class="curhat-card__like"
          class:is-active={voted}
          aria-pressed={voted}
          aria-label="Suka, {likes} suka"
          on:click={like}
        >
          <i class="bi bi-heart-fill" aria-hidden="true"></i>
          {likes}
        </button>
      {/if}
    </div>

    {#if likeError}<p class="curhat-card__error" role="alert">{likeError}</p>{/if}
  </div>
</article>

<style>
  .curhat-card { border-radius: 12px; }

  .curhat-card__media { aspect-ratio: 4 / 3; }
  .curhat-card__media img { height: 100%; max-height: none; }

  .curhat-card__eyebrow { padding: 0.3rem 0.6rem; font-size: 0.75rem; }

  /* The whole card opens the post; the like button lies above this layer. */
  .curhat-card__link { color: inherit; text-decoration: none; }
  .curhat-card__link::after { position: absolute; inset: 0; border-radius: 12px; content: ''; }
  .curhat-card__link:focus-visible { outline: none; }
  .curhat-card__link:focus-visible::after { outline: 3px solid var(--curhat-card-ink); outline-offset: -6px; }

  .curhat-card__author {
    display: inline-flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 0.4rem;
    min-width: 0;
    font-size: 0.8125rem;
    font-weight: 600;
  }
  .curhat-card__avatar {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--curhat-card-veil-strong);
    font-size: 0.75rem;
    font-weight: 800;
    line-height: 1;
  }
  .curhat-card__avatar.is-member {
    background: var(--site-primary, #f1ff32);
    color: var(--site-primary-contrast, #111111);
  }
  .curhat-card__name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .curhat-card__like {
    position: relative;
    z-index: 1;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    min-width: 48px;
    min-height: 32px;
    padding: 0 0.7rem;
    border: 0;
    border-radius: 999px;
    background: var(--curhat-card-veil);
    color: var(--curhat-card-ink);
    font-size: 0.8125rem;
    font-weight: 700;
    transition: background-color 160ms ease;
  }
  .curhat-card__like:hover,
  .curhat-card__like.is-active { background: var(--curhat-card-veil-strong); }
  .curhat-card__like:focus-visible { outline: 3px solid var(--curhat-card-ink); outline-offset: 2px; }

  .curhat-card__error { margin: 0; font-size: 0.8125rem; font-weight: 600; }

  @media (max-width: 767px) {
    .curhat-card__like { min-width: 52px; min-height: 44px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .curhat-card,
    .curhat-card:hover { transform: none; transition: none; }
  }
</style>
