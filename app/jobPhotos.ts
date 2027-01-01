import { supabase } from "./supabase";

/**
 * Job photo storage helpers (see docs/JOB_PHOTOS_SECURITY.md).
 *
 * Today the `job-photos` bucket is public and `jobs.photos` stores public
 * URLs. The plan is to make the bucket private with company-scoped storage
 * policies, after which public URLs stop working and photos must be shown
 * through short-lived signed URLs.
 *
 * This module is the safe first step that works in BOTH states:
 * - The storage path is derived from whatever is stored (public URL, signed
 *   URL, or a bare `<companyId>/<file>.jpg` path), so no data migration is
 *   needed before the bucket can be made private.
 * - Display code resolves a signed URL first and falls back to the stored
 *   value, so existing public URLs keep working until the bucket is flipped
 *   (and if signing is not permitted yet under the current policies).
 * - New uploads still store the public URL for now, because already
 *   installed app versions render `jobs.photos` entries directly as image
 *   URIs and would break on a bare path. Once a minimum app version with
 *   this module is enforced, uploads can store the bare path instead; the
 *   parser below already accepts it.
 */

export const JOB_PHOTOS_BUCKET = "job-photos";

/** Signed URLs are re-resolved on screen load; 1 hour is plenty for viewing. */
export const JOB_PHOTO_SIGNED_URL_TTL_SECONDS = 60 * 60;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Extract the storage object path (`<companyId>/<file>.jpg`) from a stored
 * photo value. Returns null for values that are not job-photos objects
 * (local picker URIs, external URLs), which must be rendered as-is.
 */
export function parseJobPhotoPath(value: string): string | null {
  if (!value) return null;

  // Bare storage path, e.g. "<companyId>/1735689600000-abc123.jpg".
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    const path = value.replace(/^\/+/, "");
    return isCompanyScopedJobPhotoPath(path) ? path : null;
  }

  // Supabase storage URLs:
  //   /storage/v1/object/public/job-photos/<path>
  //   /storage/v1/object/sign/job-photos/<path>?token=...
  //   /storage/v1/object/authenticated/job-photos/<path>
  //   /storage/v1/object/job-photos/<path>
  const marker = `/object/`;
  const markerIndex = value.indexOf(marker);
  if (markerIndex === -1) return null;
  let rest = value.slice(markerIndex + marker.length);
  for (const prefix of ["public/", "sign/", "authenticated/"]) {
    if (rest.startsWith(prefix)) {
      rest = rest.slice(prefix.length);
      break;
    }
  }
  if (!rest.startsWith(`${JOB_PHOTOS_BUCKET}/`)) return null;
  const rawPath = rest.slice(JOB_PHOTOS_BUCKET.length + 1).split(/[?#]/)[0];
  let path: string;
  try {
    path = decodeURIComponent(rawPath);
  } catch {
    path = rawPath;
  }
  return isCompanyScopedJobPhotoPath(path) ? path : null;
}

/**
 * A valid job photo path is exactly `<companyId>/<filename>` where the first
 * folder is a company UUID. This mirrors the planned storage policies, which
 * authorize on `(storage.foldername(name))[1]`. Root-level objects or extra
 * nesting would be denied by those policies, so they are rejected here too
 * instead of being signed/displayed as if they were company photos.
 */
export function isCompanyScopedJobPhotoPath(
  path: string,
  companyId?: string
): boolean {
  const parts = path.split("/");
  if (parts.length !== 2 || !parts[1]) return false;
  if (!UUID_RE.test(parts[0])) return false;
  if (companyId && parts[0].toLowerCase() !== companyId.toLowerCase()) {
    return false;
  }
  return true;
}

/**
 * Build the upload path for a new photo, or null when the company id is not
 * a UUID (in which case uploading would create an object the planned
 * company-scoped policies could never authorize — better to keep the local
 * URI fallback than to write an unreachable/orphaned object).
 */
export function buildJobPhotoPath(companyId: string): string | null {
  if (!UUID_RE.test(companyId)) return null;
  const path = `${companyId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}.jpg`;
  return isCompanyScopedJobPhotoPath(path, companyId) ? path : null;
}

// In-memory cache only: signed URLs must never be persisted to AsyncStorage
// or the database, where they would outlive their purpose and then expire.
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

/**
 * Resolve stored photo values to displayable URIs.
 *
 * Job-photos objects get a signed URL when signing succeeds; on any failure
 * (bucket still public without a SELECT policy for signing, offline, object
 * moved) the stored value is returned unchanged, which keeps today's public
 * URLs working. Non-storage values (local files) pass through untouched.
 * Never throws.
 */
export async function resolveJobPhotoUrls(
  values: string[]
): Promise<Record<string, string>> {
  const resolved: Record<string, string> = {};
  const toSign = new Map<string, string>(); // path -> original value
  const now = Date.now();

  for (const value of values) {
    if (value in resolved) continue;
    const path = parseJobPhotoPath(value);
    if (!path) {
      resolved[value] = value;
      continue;
    }
    const cached = signedUrlCache.get(path);
    if (cached && cached.expiresAt > now + 60_000) {
      resolved[value] = cached.url;
    } else {
      resolved[value] = value; // fallback until signing succeeds
      toSign.set(path, value);
    }
  }

  if (toSign.size === 0) return resolved;

  try {
    const paths = [...toSign.keys()];
    const { data, error } = await supabase.storage
      .from(JOB_PHOTOS_BUCKET)
      .createSignedUrls(paths, JOB_PHOTO_SIGNED_URL_TTL_SECONDS);
    if (error || !data) return resolved;
    for (const item of data) {
      if (item.error || !item.signedUrl || !item.path) continue;
      const original = toSign.get(item.path);
      if (!original) continue;
      signedUrlCache.set(item.path, {
        url: item.signedUrl,
        expiresAt: now + JOB_PHOTO_SIGNED_URL_TTL_SECONDS * 1000,
      });
      resolved[original] = item.signedUrl;
    }
  } catch {
    // Keep the stored values as fallback (public URLs while bucket is public).
  }
  return resolved;
}
