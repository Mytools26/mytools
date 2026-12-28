/**
 * Worker assignment identity without a schema change.
 *
 * Tools are currently assigned to a free-text worker name (`holder` /
 * `borrowed_by`). Until assignments get a real `worker_user_id` column,
 * the worker view matches that text against the signed-in worker's
 * email, email local-part, and profile display names. The reliable
 * convention for managers is: assign tools using the worker's email
 * address. A short name also works when it matches the worker's
 * profile name or the part before "@" in their email.
 */

const normalizeIdentity = (value: unknown): string =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

export type WorkerIdentityUser = {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

export const workerIdentityKeys = (user: WorkerIdentityUser): string[] => {
  const email = normalizeIdentity(user.email);
  const metadata = user.user_metadata || {};
  const candidates = [
    email,
    email.includes("@") ? email.split("@")[0] : "",
    normalizeIdentity(metadata.full_name),
    normalizeIdentity(metadata.name),
    normalizeIdentity(metadata.display_name),
    normalizeIdentity(metadata.worker_name),
  ];
  return [...new Set(candidates.filter(Boolean))];
};

export const toolBelongsToWorker = (
  tool: { holder?: unknown; borrowed_by?: unknown; borrowedBy?: unknown },
  user: WorkerIdentityUser,
): boolean => {
  const keys = workerIdentityKeys(user);
  if (keys.length === 0) return false;
  const holders = [tool.borrowed_by, tool.borrowedBy, tool.holder]
    .map(normalizeIdentity)
    .filter(Boolean);
  return holders.some((holder) => keys.includes(holder));
};
