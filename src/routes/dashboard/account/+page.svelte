<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { SubmitFunction } from '@sveltejs/kit';
  import { enhance } from '$app/forms';
  import ChannelTitle from '$components/ui/ChannelTitle.svelte';
  import PushPrompt from '$components/push/PushPrompt.svelte';
  import { hasWebFeature } from '$lib/features';
  import { buildPageTitle } from '$lib/seo';
  import { avatarUrl, initials } from '$lib/user';
  import type { ActionData, PageData } from './$types';

  export let data: PageData;
  export let form: ActionData;

  type Section = 'profile' | 'avatar' | 'password';

  /** The upload action refuses anything larger. */
  const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

  let saving: Section | null = null;
  /** A request without a usable answer; the form stays on screen instead of turning into the error page. */
  let broken: { section: string; text: string } | null = null;
  let fileInput: HTMLInputElement;
  let photo: string | null = null;
  let photoTooBig = false;

  $: profile = data.profile;
  $: pushOn = hasWebFeature(data.site?.features, 'push');
  $: saved = form?.success ? form.section : null;
  $: problem = broken ?? (form?.error ? { section: form.section, text: String(form.error) } : null);

  function submit(section: Section, reset = true): SubmitFunction {
    return ({ cancel, submitter }) => {
      if (saving) return cancel();
      saving = section;
      broken = null;
      form = null;
      return async ({ result, update }) => {
        if (result.type === 'error') {
          broken = {
            section,
            text: result.status === 413
              ? 'Gambar ini terlalu besar. Pilih gambar lain yang lebih kecil.'
              : 'Belum tersimpan. Periksa koneksimu, lalu coba lagi.',
          };
        } else {
          await update({ reset });
          if (result.type === 'success') {
            if (section === 'avatar') showPhoto(null);
            // update() moves focus to the top of the page. The photo button is gone once its photo is saved.
            (section === 'avatar' ? fileInput : submitter)?.focus({ preventScroll: true });
          }
        }
        saving = null;
      };
    };
  }

  function showPhoto(file: File | null) {
    if (photo) URL.revokeObjectURL(photo);
    photo = file ? URL.createObjectURL(file) : null;
  }

  function pickPhoto(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    photoTooBig = !!file && file.size > MAX_PHOTO_BYTES;
    if (photoTooBig) input.value = '';
    broken = null;
    form = null;
    showPhoto(photoTooBig ? null : file);
  }

  onDestroy(() => showPhoto(null));
</script>

<svelte:head><title>{buildPageTitle('Pengaturan', data.settings?.site_name ?? 'Mokultur')}</title></svelte:head>

<section aria-labelledby="me-settings-heading">
  <div class="me-head">
    <div>
      <h2 id="me-settings-heading"><ChannelTitle title="Pengaturan" lead="Semua" /></h2>
      <p>Perbarui profil, foto, dan keamanan akunmu.</p>
    </div>
  </div>

  <div class="acc-grid">
    <div class="acc-col">
      {#if pushOn}
        <section class="me-card" aria-labelledby="acc-push-heading">
          <h3 id="acc-push-heading"><i class="bi bi-bell" aria-hidden="true"></i> Notifikasi</h3>
          <PushPrompt variant="setting" />
        </section>
      {/if}

      <section class="me-card" aria-labelledby="acc-profile-heading">
        <h3 id="acc-profile-heading"><i class="bi bi-person" aria-hidden="true"></i> Profil</h3>
        <form class="acc-form" method="POST" action="?/profile" use:enhance={submit('profile', false)}>
          <div>
            <label for="acc-name">Nama</label>
            <input id="acc-name" class="form-control acc-input" type="text" name="name" autocomplete="name" required minlength="2" maxlength="100" value={profile.name} />
          </div>
          <div>
            <label for="acc-email">Email</label>
            <input id="acc-email" class="form-control acc-input" type="email" value={profile.email} disabled aria-describedby="acc-email-help" />
            <div class="form-text" id="acc-email-help">Email tidak bisa diubah.</div>
          </div>
          <div>
            <label for="acc-username">Username</label>
            <input id="acc-username" class="form-control acc-input" type="text" name="username" autocomplete="nickname" autocapitalize="none" spellcheck="false" minlength="3" maxlength="30" pattern="[a-zA-Z0-9_]*" title="Huruf, angka, dan garis bawah" value={profile.username ?? ''} aria-describedby="acc-username-help" />
            <div class="form-text" id="acc-username-help">Opsional, 3 sampai 30 karakter: huruf, angka, dan garis bawah. Dipakai di alamat profil publikmu.</div>
          </div>
          <div>
            <label for="acc-bio">Bio</label>
            <textarea id="acc-bio" class="form-control acc-input" name="description" rows="3" maxlength="255" placeholder="Ceritakan sedikit tentang dirimu…">{profile.description ?? ''}</textarea>
          </div>
          <div class="acc-row">
            <div>
              <label for="acc-instagram">Instagram</label>
              <input id="acc-instagram" class="form-control acc-input" type="text" name="instagram" autocapitalize="none" spellcheck="false" placeholder="@username atau URL" value={profile.instagram ?? ''} />
            </div>
            <div>
              <label for="acc-facebook">Facebook</label>
              <input id="acc-facebook" class="form-control acc-input" type="text" name="facebook" autocapitalize="none" spellcheck="false" placeholder="username atau URL" value={profile.facebook ?? ''} />
            </div>
          </div>
          {#if problem?.section === 'profile'}<p class="reader-error acc-error" role="alert">{problem.text}</p>{/if}
          <div class="acc-actions">
            <p class="acc-saved" role="status">{#if saved === 'profile'}<i class="bi bi-check2-circle" aria-hidden="true"></i> Profil tersimpan.{/if}</p>
            <button class="theme-btn theme-btn--primary theme-btn--sm" class:is-loading={saving === 'profile'} aria-disabled={saving !== null} type="submit">{saving === 'profile' ? 'Menyimpan…' : 'Simpan profil'}</button>
          </div>
        </form>
      </section>
    </div>

    <div class="acc-col">
      <section class="me-card" aria-labelledby="acc-photo-heading">
        <h3 id="acc-photo-heading"><i class="bi bi-image" aria-hidden="true"></i> Foto profil</h3>
        <form class="acc-photo" method="POST" action="?/avatar" enctype="multipart/form-data" use:enhance={submit('avatar')}>
          <div class="acc-photo__frame">
            {#if photo}
              <img src={photo} alt="Pratinjau foto baru" width="96" height="96" />
            {:else if profile.img}
              <img src={avatarUrl(profile.img)} alt="Foto profilmu sekarang" width="96" height="96" />
            {:else}
              <span aria-hidden="true">{initials(profile.name)}</span>
            {/if}
          </div>
          <div class="acc-photo__controls">
            <input id="acc-photo-file" class="visually-hidden" type="file" name="avatar" accept="image/jpeg,image/png,image/webp" required aria-describedby="acc-photo-help" bind:this={fileInput} on:change={pickPhoto} />
            <label class="theme-btn theme-btn--see-all theme-btn--sm" for="acc-photo-file"><i class="bi bi-upload" aria-hidden="true"></i> Pilih gambar</label>
            <div class="form-text" id="acc-photo-help">Disimpan berukuran 256×256 piksel. Maksimal 4 MB.</div>
            {#if photoTooBig}
              <p class="reader-error acc-error" role="alert">Ukuran gambar maksimal 4 MB. Pilih gambar lain yang lebih kecil.</p>
            {:else if problem?.section === 'avatar'}
              <p class="reader-error acc-error" role="alert">{problem.text}</p>
            {/if}
            {#if photo}
              <button class="theme-btn theme-btn--primary theme-btn--sm" class:is-loading={saving === 'avatar'} aria-disabled={saving !== null} type="submit">{saving === 'avatar' ? 'Mengunggah…' : 'Simpan foto'}</button>
            {/if}
            <p class="acc-saved" role="status">{#if saved === 'avatar'}<i class="bi bi-check2-circle" aria-hidden="true"></i> Foto profil tersimpan.{/if}</p>
          </div>
        </form>
      </section>

      <section class="me-card" aria-labelledby="acc-password-heading">
        <h3 id="acc-password-heading"><i class="bi bi-shield-lock" aria-hidden="true"></i> Ganti password</h3>
        <form class="acc-form" method="POST" action="?/password" use:enhance={submit('password')}>
          <div>
            <label for="acc-current">Password lama</label>
            <input id="acc-current" class="form-control acc-input" type="password" name="currentPassword" autocomplete="current-password" required />
          </div>
          <div class="acc-row">
            <div>
              <label for="acc-new">Password baru</label>
              <input id="acc-new" class="form-control acc-input" type="password" name="newPassword" autocomplete="new-password" required minlength="8" aria-describedby="acc-new-help" />
              <div class="form-text" id="acc-new-help">Minimal 8 karakter.</div>
            </div>
            <div>
              <label for="acc-confirm">Konfirmasi password</label>
              <input id="acc-confirm" class="form-control acc-input" type="password" name="confirmPassword" autocomplete="new-password" required minlength="8" />
            </div>
          </div>
          {#if problem?.section === 'password'}<p class="reader-error acc-error" role="alert">{problem.text}</p>{/if}
          <div class="acc-actions">
            <p class="acc-saved" role="status">{#if saved === 'password'}<i class="bi bi-check2-circle" aria-hidden="true"></i> Password berhasil diubah.{/if}</p>
            <button class="theme-btn theme-btn--primary theme-btn--sm" class:is-loading={saving === 'password'} aria-disabled={saving !== null} type="submit">{saving === 'password' ? 'Menyimpan…' : 'Ganti password'}</button>
          </div>
        </form>
      </section>
    </div>
  </div>
</section>

<style>
  .acc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; align-items: start; }
  .acc-col { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }

  .acc-form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.9rem; }
  .acc-form label { display: block; margin-bottom: 0.35rem; font-size: 0.8125rem; font-weight: 700; }
  .acc-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.9rem; }

  .acc-input { min-height: 44px; border-color: #d1d5db; border-radius: 12px; font-size: 0.875rem; }
  .acc-input:focus {
    border-color: var(--site-dark, #111111);
    outline: 2px solid transparent;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--site-primary, #f1ff32) 55%, transparent);
  }
  .form-text { margin-top: 0.3rem; font-size: 0.75rem; }

  .acc-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 0.75rem; }
  .acc-error { margin: 0; }
  .acc-saved { margin: 0; font-size: 0.8125rem; font-weight: 700; }

  .acc-photo { display: flex; flex-wrap: wrap; align-items: center; gap: 1.1rem; }
  .acc-photo__frame {
    display: grid;
    place-items: center;
    flex: none;
    width: 96px;
    height: 96px;
    overflow: hidden;
    border-radius: 50%;
    background: var(--site-primary, #f1ff32);
    color: var(--site-primary-contrast, #111111);
    font-size: 1.75rem;
    font-weight: 800;
  }
  .acc-photo__frame img { width: 100%; height: 100%; object-fit: cover; }
  .acc-photo__controls { display: flex; flex: 1 1 200px; flex-direction: column; align-items: flex-start; gap: 0.5rem; }
  .acc-photo__controls input:focus-visible + label { outline: 3px solid currentColor; outline-offset: 2px; }

  @media (max-width: 860px) {
    .acc-grid { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 768px) {
    /* Under 16px iOS zooms into the field. */
    .acc-input { font-size: 16px; }
  }
  @media (max-width: 575px) {
    .acc-row { grid-template-columns: minmax(0, 1fr); }
  }
</style>
