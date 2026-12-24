<script lang="ts">
  import type { TalentListItem } from '$lib/api';
  import { imgFallback } from '$lib/format';
  import { imgSrcset, imgUrl } from '$lib/img';
  import { compactNumber } from '$lib/format';
  import TalentBadges from './TalentBadges.svelte';

  export let talent: TalentListItem;
</script>

<a class="talent-card" href="/talent/{talent.slug}" style={`--talent-color: ${talent.themeColor}`}>
  <img
    class="talent-card__avatar"
    src={imgUrl(talent.avatar, 216)}
    srcset={imgSrcset(talent.avatar, 108)}
    sizes="108px"
    alt=""
    width="108"
    height="108"
    loading="lazy"
    decoding="async"
    on:error={imgFallback}
  />

  <h3 class="talent-card__name">{talent.alias}</h3>

  {#if talent.tagline}<p class="talent-card__tagline">{talent.tagline}</p>{/if}

  <!-- One badge: at this width a second one wraps and leaves the row ragged. -->
  <div class="talent-card__badges"><TalentBadges badges={talent.badges} max={1} size="sm" /></div>

  {#if talent.instagramUsername || talent.igFollowers > 0}
    <p class="talent-card__meta">
      {#if talent.instagramUsername}<span><i class="bi bi-instagram" aria-hidden="true"></i> @{talent.instagramUsername}</span>{/if}
      {#if talent.igFollowers > 0}<strong>{compactNumber(talent.igFollowers)} pengikut</strong>{/if}
    </p>
  {/if}
</a>

<style>
  .talent-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 0;
    padding: 1.5rem 1rem 1.25rem;
    border: 1px solid var(--bs-border-color, #e5e7eb);
    border-radius: 12px;
    background: var(--bs-body-bg, #ffffff);
    color: inherit;
    text-align: center;
    text-decoration: none;
    transition: border-color 160ms ease, transform 160ms ease, box-shadow 160ms ease;
  }
  .talent-card:hover {
    border-color: var(--talent-color, var(--site-primary, #f1ff32));
    transform: translateY(-3px);
    box-shadow: 0 12px 28px rgb(0 0 0 / 9%);
  }

  .talent-card__avatar {
    width: 108px;
    height: 108px;
    margin-bottom: 0.85rem;
    border: 3px solid var(--talent-color, var(--site-primary, #f1ff32));
    border-radius: 50%;
    object-fit: cover;
  }

  .talent-card__name { margin: 0; font-size: 1.05rem; font-weight: 800; letter-spacing: -0.01em; overflow-wrap: anywhere; }

  /* Two lines keep every card in a row the same height. */
  .talent-card__tagline {
    display: -webkit-box;
    overflow: hidden;
    margin: 0.3rem 0 0;
    color: var(--bs-secondary-color, #6b7280);
    font-size: 0.83rem;
    line-height: 1.35;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .talent-card__badges { margin-top: 0.7rem; }

  /* Pushed down so the follower counts line up when taglines differ in length. */
  .talent-card__meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.1rem 0.5rem;
    margin: auto 0 0;
    padding-top: 0.7rem;
    color: var(--bs-secondary-color, #6b7280);
    font-size: 0.78rem;
    overflow-wrap: anywhere;
  }
  .talent-card__meta strong { color: var(--bs-body-color, #1a1a1a); font-weight: 700; }

  @media (max-width: 575px) {
    .talent-card { padding: 1.25rem 0.75rem 1rem; }
    .talent-card__avatar { width: 88px; height: 88px; }
  }
</style>
