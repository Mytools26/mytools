import { supabase } from "./supabase";
import { withTimeout } from "./utils/timeout";

/**
 * Returns the current user's company id, or null when the user has no
 * company membership yet. Tools should be scoped by company (not only by
 * the user who created them) so managers and workers of the same company
 * see the same inventory. RLS must still enforce this on the server.
 */
export const getCurrentCompanyId = async (userId: string): Promise<string | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const { data, error } = await withTimeout(
      supabase
        .from("company_members")
        .select("company_id")
        .eq("user_id", userId)
        .limit(1)
        .abortSignal(controller.signal)
        .maybeSingle(),
      7000
    );
    if (error || !data?.company_id) return null;
    return data.company_id as string;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
