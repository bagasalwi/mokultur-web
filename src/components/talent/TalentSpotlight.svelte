<script lang="ts">
  import type { TalentListItem } from '$lib/api';
  import { imgFallback } from '$lib/format';
  import { imgSrcset, imgUrl } from '$lib/img';
  import { compactNumber } from '$lib/format';
  import TalentBadges from './TalentBadges.svelte';

  export let talent: TalentListItem;
</script>

<article class="spotlight" style={`--talent-color: ${talent.themeColor}`}>
  <!-- Heavily blurred, so the smallest size is enough. -->
  <img class="spotlight__backdrop" src={imgUrl(talent.avatar, 160)} alt="" loading="lazy" decoding="async" />
  <div class="spotlight__scrim"></div>

  <div class="spotlight__inner">
    <img
      class="spotlight__portrait"
      src={imgUrl(talent.avatar, 300)}
      srcset={imgSrcset(talent.avatar, 150)}
      sizes="(max-width: 767px) 96px, 150px"
      alt=""
      width="150"
      height="150"
      decoding="async"
      on:error={imgFallback}
    />

    <div class="spotlight__body">
      <h2 class="spotlight__name"><a href="/talent/{talent.slug}">{talent.alias}</a></h2>
      {#if talent.tagline}<p class="spotlight__tagline">{talent.tagline}</p>{/if}
      <div class="spotlight__badges"><TalentBadges badges={talent.badges} max={2} surface="dark" /></div>

      <p class="spotlight__meta">
        {#if talent.instagramUsername}<span><i class="bi bi-instagram" aria-hidden="true"></i> @{talent.instagramUsername}</span>{/if}
        {#if talent.igFollowers > 0}<span class="spotlight__followers"><strong>{compactNumber(talent.igFollowers)}</strong> pengikut</span>{/if}
        {#if talent.collabCount > 0}<span><strong>{talent.collabCount}</strong> reels kolaborasi</span>{/if}
      </p>

      <a class="theme-btn theme-btn--primary theme-btn--sm" href="/talent/{talent.slug}" aria-label="Lihat profil {talent.alias}">
        Lihat profil <i class="bi bi-arrow-right" aria-hidden="true"></i>
      </a>
    </div>

    {#if talent.igFollowers > 0}
      <p class="spotlight__reach"><strong>{compactNumber(talent.igFollowers)}</strong> pengikut</p>
    {/if}
  </div>
</article>

<style>
  .spotlight { position: relative; overflow: hidden; height: 100%; border-radius: 18px; background: #14181d; color: #ffffff; isolation: isolate; }
  .spotlight :global(:is(a, button):focus-visible) { outline-color: #ffffff; }

  .spotlight__backdrop { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; filter: blur(30px) saturate(1.3); transform: scale(1.25); }
  .spotlight__scrim { position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgb(0 0 0 / 90%), rgb(0 0 0 / 74%) 60%, rgb(0 0 0 / 66%)); }

  /* The side padding leaves room for the carousel's arrows. */
  .spotlight__inner { display: flex; align-items: center; gap: clamp(1rem, 3vw, 2rem); height: 100%; min-height: 260px; padding: clamp(1.25rem, 3vw, 2rem) clamp(1.25rem, 5vw, 3.75rem); }

  .spotlight__portrait { flex: none; width: clamp(96px, 13vw, 150px); height: auto; aspect-ratio: 1; border: 3px solid var(--talent-color, var(--site-primary, #f1ff32)); border-radius: 50%; object-fit: cover; }

  .spotlight__body { flex: 1; min-width: 0; }
  .spotlight__name { margin: 0; font-size: clamp(1.4rem, 3.4vw, 2.2rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; overflow-wrap: anywhere; }
  .spotlight__name a { color: #ffffff; text-decoration: none; }
  .spotlight__name a:hover { color: var(--site-primary, #f1ff32); }
  .spotlight__tagline { margin: 0.4rem 0 0; color: rgb(255 255 255 / 80%); font-size: 0.92rem; }
  .spotlight__badges { margin-top: 0.75rem; }
  .spotlight__meta { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; margin: 0.75rem 0 1rem; color: rgb(255 255 255 / 78%); font-size: 0.85rem; }
  .spotlight__meta strong { color: #ffffff; }

  .spotlight__reach { display: flex; flex: none; flex-direction: column; align-items: flex-end; margin: 0; padding-left: 1rem; color: rgb(255 255 255 / 80%); font-size: 0.8125rem; }
  .spotlight__reach strong { color: var(--site-primary, #f1ff32); font-size: clamp(1.8rem, 4vw, 3rem); font-weight: 800; letter-spacing: -0.04em; line-height: 1; }

  /* The follower count shows once: large on the right, or in the meta line on phones. */
  @media (min-width: 768px) {
    .spotlight__followers { display: none; }
  }
  @media (max-width: 767px) {
    .spotlight__reach { display: none; }
    .spotlight__body .theme-btn { min-height: 44px; }
  }
  @media (max-width: 575px) {
    .spotlight__inner { align-items: flex-start; gap: 0.9rem; min-height: 0; }
  }
</style>
