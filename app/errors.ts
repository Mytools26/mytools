// Friendly, honest error messages. Raw backend errors (Postgres/RLS
// details, stack text) must not be shown to customers: they leak schema
// details and read as broken. Log the raw error for debugging, show a
// short actionable message.

const KNOWN: { match: RegExp; message: string }[] = [
  { match: /invalid login credentials/i, message: "Wrong email or password." },
  { match: /email not confirmed/i, message: "Please confirm your email first — check your inbox for the confirmation link." },
  { match: /user already registered/i, message: "This email already has an account. Try logging in instead." },
  { match: /password.*(at least|too short|weak)/i, message: "Password is too short. Use at least 8 characters." },
  { match: /rate limit|too many requests/i, message: "Too many attempts. Please wait a minute and try again." },
  { match: /network|fetch failed|failed to fetch/i, message: "No connection. Check your internet and try again." },
  { match: /row-level security|permission denied|not authorized|unauthorized/i, message: "You do not have permission for this action. If this is wrong, contact your company manager." },
  { match: /duplicate key|already exists/i, message: "This already exists." },
  { match: /scanner is not configured/i, message: "AI scanner is not activated yet for this company." },
];

export const friendlyError = (error: unknown, fallback = "Something went wrong. Please try again."): string => {
  const raw =
    error instanceof Error ? error.message :
    typeof error === "string" ? error :
    (error as { message?: string } | null)?.message ?? "";
  if (raw) console.error("ToolSync error:", raw);
  for (const { match, message } of KNOWN) {
    if (match.test(raw)) return message;
  }
  return fallback;
};

export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
