<script lang="ts">
  import { PUBLIC_API_URL } from '$env/static/public';
  import type { CurhatanItem } from '$lib/api';
  import { createEventDispatcher } from 'svelte';

  export let siteName = 'Mokultur';
  export let user: AuthUser | null = null;

  const MAX_TEXT = 250;
  const MAX_NAME = 30;
  /** The API sends these in English; every other message is ready for the reader. */
  const RAW_ERRORS = ['Validation failed', 'Too many requests', 'Internal server error'];

  const dispatch = createEventDispatcher<{ submitted: CurhatanItem }>();

  let curhatan = '';
  let curhatanDari = '';
  let postAsAccount = true;
  let loading = false;
  let success = false;
  let error = '';
  let errorField: 'text' | 'name' | null = null;
  let textField: HTMLTextAreaElement;
  let nameField: HTMLInputElement | null = null;

  $: asAccount = Boolean(user) && postAsAccount;
  $: charCount = curhatan.length;
  $: overLimit = charCount > MAX_TEXT;

  function reject(message: string, field: 'text' | 'name' | null = null) {
    error = message;
    errorField = field;
    if (field === 'text') textField.focus();
    if (field === 'name') nameField?.focus();
  }

  function serverMessage(status: number, message: unknown): string {
    if (status < 500 && typeof message === 'string' && message && !RAW_ERRORS.includes(message)) return message;
    if (status === 429) return 'Terlalu sering mengirim. Tunggu sebentar, lalu coba lagi.';
    if (status >= 400 && status < 500) return 'Curhatan ini belum bisa dikirim. Periksa lagi isinya, lalu coba lagi.';
    return 'Curhatan belum terkirim karena server bermasalah. Coba lagi sebentar lagi.';
  }

  async function handleSubmit() {
    if (loading) return;
    error = '';
    errorField = null;
    success = false;

    const text = curhatan.trim();
    const name = curhatanDari.trim();
    if (!text) return reject('Ceritanya jangan kosong ya.', 'text');
    if (overLimit) return reject(`Maksimal ${MAX_TEXT} karakter.`, 'text');
    if (!asAccount && !name) return reject('Nama atau panggilan wajib diisi.', 'name');
    if (!asAccount && name.length > MAX_NAME) return reject(`Nama maksimal ${MAX_NAME} karakter.`, 'name');

    const form = new FormData();
    form.append('curhatan', text);
    // Without a name the API signs the post with the account of the session cookie.
    if (!asAccount) form.append('curhatan_dari', name);

    loading = true;
    try {
      const res = await fetch(`${PUBLIC_API_URL}/api/curhatan`, {
        method: 'POST',
        body: form,
        credentials: 'include',
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json.data) return reject(serverMessage(res.status, json?.error));

      success = true;
      curhatan = '';
      if (!asAccount) curhatanDari = '';
      dispatch('submitted', json.data);
    } catch {
      reject('Curhatan belum terkirim. Periksa koneksi internetmu, lalu coba lagi.');
    } finally {
      loading = false;
    }
  }
</script>

<form on:submit|preventDefault={handleSubmit} novalidate>
  <div class="collab-field">
    <div class="collab-field__label-wrap">
      <label for="curhatan-text" class="collab-field__label">Ceritanya</label>
      <span id="curhatan-count" class="collab-field__hint" class:is-over={overLimit}>{charCount}/{MAX_TEXT}</span>
    </div>
    <textarea
      id="curhatan-text"
      rows="3"
      class="collab-field__control collab-field__control--textarea"
      placeholder="Lagi pengen cerita apa hari ini?"
      aria-invalid={overLimit || errorField === 'text'}
      aria-describedby={errorField === 'text' ? 'curhatan-error curhatan-help curhatan-count' : 'curhatan-help curhatan-count'}
      bind:value={curhatan}
      bind:this={textField}
      on:input={() => (success = false)}
    ></textarea>
    <div id="curhatan-help" class="collab-field__meta">
      <span>Boleh anonim, boleh pakai namamu.</span>
      <span>Jangan sebar data pribadi atau ujaran kebencian, ya.</span>
    </div>
  </div>

  {#if user}
    <label class="curhat-account-toggle">
      <input type="checkbox" bind:checked={postAsAccount} />
      <span>Posting sebagai <strong>{user.name}</strong> <em>(akun saya)</em></span>
    </label>
  {/if}

  {#if !asAccount}
    <div class="collab-field">
      <div class="collab-field__label-wrap">
        <label for="curhatan-dari" class="collab-field__label">Dari siapa?</label>
        <span id="curhatan-dari-help" class="collab-field__hint">Nama samaran juga boleh.</span>
      </div>
      <input
        id="curhatan-dari"
        type="text"
        class="collab-field__control"
        placeholder="Misal: seorang wibu lelah"
        maxlength={MAX_NAME}
        autocomplete="off"
        aria-invalid={errorField === 'name'}
        aria-describedby={errorField === 'name' ? 'curhatan-error curhatan-dari-help' : 'curhatan-dari-help'}
        bind:value={curhatanDari}
        bind:this={nameField}
      />
    </div>
  {/if}

  {#if error}<p id="curhatan-error" class="collab-field__error" role="alert">{error}</p>{/if}

  <div role="status">
    {#if success}
      <p class="curhat-form__done"><i class="bi bi-check-circle-fill" aria-hidden="true"></i> Curhatan berhasil dikirim!</p>
    {/if}
  </div>

  <button type="submit" class="theme-btn theme-btn--primary curhat-form__submit" class:is-loading={loading} aria-busy={loading}>
    <i class="bi {loading ? 'bi-hourglass-split' : 'bi-send-fill'}" aria-hidden="true"></i>
    {loading ? 'Mengirim...' : 'Kirim Curhatan'}
  </button>

  <p class="curhat-form__terms">Dengan mengirim, kamu setuju tidak melanggar aturan komunitas {siteName}.</p>
</form>

<style>
  .collab-field__hint.is-over { color: #ffb4b4; font-weight: 700; }

  .collab-field__control { background: #ffffff; }
  .collab-field__control::placeholder { color: #4b5563; opacity: 1; }
  .collab-field__control:focus-visible { outline: 3px solid #ffffff; outline-offset: 2px; }
  .collab-field__control[aria-invalid='true'] { border-color: #ffb4b4; }

  .collab-field__error { margin: 0 0 0.75rem; font-size: 0.8125rem; font-weight: 600; }

  .curhat-account-toggle {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 44px;
    margin-bottom: 0.9rem;
    padding: 0.5rem 0.85rem;
    border: 1px solid color-mix(in srgb, var(--site-primary, #f1ff32) 45%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, var(--site-primary, #f1ff32) 12%, transparent);
    color: #ffffff;
    font-size: 0.8125rem;
    cursor: pointer;
  }
  .curhat-account-toggle em { color: rgba(255, 255, 255, 0.78); font-style: normal; }
  .curhat-account-toggle input {
    flex: none;
    width: 18px;
    height: 18px;
    accent-color: var(--site-primary, #f1ff32);
    cursor: pointer;
  }
  .curhat-account-toggle input:focus-visible { outline: 3px solid #ffffff; outline-offset: 2px; }

  .curhat-form__done { margin: 0 0 0.75rem; color: #86efac; font-size: 0.875rem; font-weight: 600; }
  .curhat-form__submit:focus-visible { outline: 3px solid #ffffff; outline-offset: 2px; }
  .curhat-form__terms { margin: 0.75rem 0 0; color: rgba(255, 255, 255, 0.78); font-size: 0.75rem; }

  @media (max-width: 767px) {
    /* Phones zoom in on a focused field below 16px. */
    .collab-field__control { font-size: 1rem; }
    .curhat-form__submit { min-height: 44px; }
  }
</style>
