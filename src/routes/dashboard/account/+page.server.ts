import { fail, redirect } from '@sveltejs/kit';
import { PUBLIC_API_URL } from '$env/static/public';
import { setSessionCookie } from '$lib/auth';
import type { Actions, PageServerLoad } from './$types';

const COOKIE = 'mokultur_token';

type Failure = { status: number; error: string };

/**
 * One request to the API with the reader's session. An API that cannot be
 * reached counts as a refusal with the same message, so the form keeps what was
 * typed instead of turning into an error page.
 */
async function send(fetcher: typeof fetch, token: string, path: string, init: RequestInit, message: string): Promise<{ data: Record<string, any> } | Failure> {
  const res = await fetcher(`${PUBLIC_API_URL}${path}`, { ...init, headers: { ...init.headers, cookie: `${COOKIE}=${token}` } }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok) return { status: res?.status ?? 503, error: data?.error ?? message };
  return { data: data ?? {} };
}

/**
 * The dashboard layout already loads the signed-in profile from /api/auth/me
 * and guards the route, so this reuses it rather than making the same call
 * again. Form actions invalidate load functions, the layout's included, so the
 * form still redraws with freshly saved values.
 */
export const load: PageServerLoad = async ({ parent }) => {
  const { profile } = await parent();
  return { profile };
};

export const actions: Actions = {
  profile: async ({ request, cookies, fetch, locals }) => {
    if (!locals.user) throw redirect(303, '/auth/login?redirect=/dashboard/account');

    const fd = await request.formData();
    const payload = {
      name: String(fd.get('name') ?? '').trim(),
      username: String(fd.get('username') ?? '').trim(),
      description: String(fd.get('description') ?? '').trim(),
      instagram: String(fd.get('instagram') ?? '').trim(),
      facebook: String(fd.get('facebook') ?? '').trim(),
    };

    const saved = await send(fetch, cookies.get(COOKIE) ?? '', '/api/auth/profile', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }, 'Profil belum tersimpan. Coba lagi.');
    if ('error' in saved) return fail(saved.status, { section: 'profile', error: saved.error });

    if (saved.data.user) await setSessionCookie(cookies, saved.data.user);
    return { section: 'profile', success: 'Profil tersimpan.' };
  },

  avatar: async ({ request, cookies, fetch, locals }) => {
    if (!locals.user) throw redirect(303, '/auth/login?redirect=/dashboard/account');

    const fd = await request.formData();
    const avatar = fd.get('avatar');
    if (!(avatar instanceof File) || avatar.size === 0) {
      return fail(400, { section: 'avatar', error: 'Pilih gambar dulu.' });
    }
    if (avatar.size > 4 * 1024 * 1024) {
      return fail(400, { section: 'avatar', error: 'Ukuran gambar maksimal 4 MB.' });
    }

    const forward = new FormData();
    forward.set('avatar', avatar);

    const token = cookies.get(COOKIE) ?? '';
    const saved = await send(fetch, token, '/api/auth/avatar', { method: 'POST', body: forward }, 'Foto belum terunggah. Coba lagi.');
    if ('error' in saved) return fail(saved.status, { section: 'avatar', error: saved.error });

    // re-fetch full user to refresh cookie payload
    const me = await send(fetch, token, '/api/auth/me', {}, '');
    if ('data' in me && me.data.user) await setSessionCookie(cookies, me.data.user);

    return { section: 'avatar', success: 'Foto profil tersimpan.', img: saved.data.img };
  },

  password: async ({ request, cookies, fetch, locals }) => {
    if (!locals.user) throw redirect(303, '/auth/login?redirect=/dashboard/account');

    const fd = await request.formData();
    const currentPassword = String(fd.get('currentPassword') ?? '');
    const newPassword = String(fd.get('newPassword') ?? '');
    const confirmPassword = String(fd.get('confirmPassword') ?? '');

    if (!currentPassword || !newPassword) {
      return fail(400, { section: 'password', error: 'Semua kolom password wajib diisi.' });
    }
    if (newPassword.length < 8) {
      return fail(400, { section: 'password', error: 'Password baru minimal 8 karakter.' });
    }
    if (newPassword !== confirmPassword) {
      return fail(400, { section: 'password', error: 'Konfirmasi password tidak cocok.' });
    }

    const changed = await send(fetch, cookies.get(COOKIE) ?? '', '/api/auth/change-password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    }, 'Password belum berubah. Coba lagi.');
    if ('error' in changed) return fail(changed.status, { section: 'password', error: changed.error });

    return { section: 'password', success: 'Password berhasil diubah.' };
  },
};
