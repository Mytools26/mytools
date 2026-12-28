import { supabase } from "./supabase";

/**
 * Returns the current user's company id, or null when the user has no
 * company membership yet. Tools should be scoped by company (not only by
 * the user who created them) so managers and workers of the same company
 * see the same inventory. RLS must still enforce this on the server.
 */
export const getCurrentCompanyId = async (userId: string): Promise<string | null> => {
  const { data, error } = await supabase
    .from("company_members")
    .select("company_id")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  if (error || !data?.company_id) return null;
  return data.company_id as string;
};
