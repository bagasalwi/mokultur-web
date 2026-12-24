import type { TalentTier } from '$lib/api';

export const TIER_LABELS: Record<TalentTier, string> = {
  verified: 'Terverifikasi',
  partner: 'Partner',
  general: 'Umum',
};

/**
 * Turn a contact link into a WhatsApp message that already names the talent.
 *
 * Only WhatsApp links get the treatment — anything else is returned untouched,
 * so an admin can point the CTA at an email or a form without it being mangled.
 */
export function collabLink(url: string | null, alias: string): string | null {
  if (!url) return null;

  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    return url;
  }

  if (!/(^|\.)wa\.me$|(^|\.)whatsapp\.com$/.test(parsed.hostname)) return url;

  parsed.searchParams.set('text', `Halo Mokultur, saya tertarik untuk kolaborasi dengan ${alias}.`);

  return parsed.toString();
}
