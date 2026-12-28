import { supabase } from "./supabase";

// Ελέγχει αν το id είναι real Supabase UUID
export const isCloudToolId = (id?: string | null) => {
  return !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
};

export type HistoryLogInput = {
  type: "ADD" | "ASSIGN" | "RETURN" | "DELETE" | "UPDATE" | "CUSTOM_TOOL" | "WAREHOUSE";
  toolName: string;
  quantity?: string;
  workerName?: string;
  location?: string;
  message: string;
};

/**
 * Best-effort cloud history insert. Local history is always kept by the
 * store; a cloud failure must not undo a tool movement that already
 * succeeded, so this logs and returns false instead of throwing.
 * Columns match what app/history.tsx reads from history_logs.
 */
export const cloudInsertHistoryLog = async (log: HistoryLogInput): Promise<boolean> => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;

    const { error } = await supabase.from("history_logs").insert({
      user_id: user.id,
      type: log.type,
      tool_name: log.toolName,
      quantity: log.quantity || "",
      worker_name: log.workerName || "",
      location: log.location || "",
      message: log.message,
    });

    if (error) {
      console.error("cloudInsertHistoryLog error:", error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.error("cloudInsertHistoryLog error:", error);
    return false;
  }
};

const fetchToolRow = async (id: string) => {
  const { data, error } = await supabase.from("tools").select("*").eq("id", id).single();
  if (error || !data) {
    if (error) console.error("fetchToolRow error:", error.message);
    return null;
  }
  return data as Record<string, any>;
};

const stripRowIdentity = (row: Record<string, any>) => {
  const { id, created_at, updated_at, ...rest } = row;
  void id;
  void created_at;
  void updated_at;
  return rest;
};

const toQuantity = (value: unknown) => {
  const n = Number(value || 0);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
};

/**
 * Assign (part of) a cloud tool row to a worker, mirroring the local
 * store split: a partial assign keeps the remaining quantity on the
 * original row as Available and inserts a new In Use row for the worker.
 * Returns true when cloud is in sync (or the tool is local-only).
 */
export const cloudAssignTool = async (
  id: string,
  workerName: string,
  quantity?: string | number,
  location?: string
): Promise<boolean> => {
  if (!isCloudToolId(id)) return true;

  const row = await fetchToolRow(id);
  if (!row) return false;

  const currentQuantity = Math.max(toQuantity(row.quantity), 1);
  const requested = quantity === undefined ? currentQuantity : Math.max(toQuantity(quantity), 1);
  const assignedQuantity = Math.min(requested, currentQuantity);
  const remainingQuantity = currentQuantity - assignedQuantity;
  const assignedLocation = location?.trim() || row.location || "Warehouse";

  if (remainingQuantity > 0) {
    const { error: insertError } = await supabase.from("tools").insert({
      ...stripRowIdentity(row),
      quantity: String(assignedQuantity),
      holder: workerName,
      borrowed_by: workerName,
      location: assignedLocation,
      status: "In Use",
      return_date: null,
    });
    if (insertError) {
      console.error("cloudAssignTool insert error:", insertError.message);
      return false;
    }

    const { error: updateError } = await supabase
      .from("tools")
      .update({
        quantity: String(remainingQuantity),
        holder: "",
        borrowed_by: "",
        status: "Available",
      })
      .eq("id", id);
    if (updateError) {
      console.error("cloudAssignTool update error:", updateError.message);
      return false;
    }
  } else {
    const { error } = await supabase
      .from("tools")
      .update({
        holder: workerName,
        borrowed_by: workerName,
        location: assignedLocation,
        status: "In Use",
        return_date: null,
      })
      .eq("id", id);
    if (error) {
      console.error("cloudAssignTool error:", error.message);
      return false;
    }
  }

  await cloudInsertHistoryLog({
    type: "ASSIGN",
    toolName: row.name || "",
    quantity: String(assignedQuantity),
    workerName,
    location: assignedLocation,
    message: `${row.name || "Tool"} x${assignedQuantity} assigned to ${workerName}`,
  });
  return true;
};

/**
 * Return (part of) a cloud tool row to the warehouse, mirroring the
 * local store split for partial returns.
 * Returns true when cloud is in sync (or the tool is local-only).
 */
export const cloudReturnTool = async (
  id: string,
  quantity?: string | number
): Promise<boolean> => {
  if (!isCloudToolId(id)) return true;

  const row = await fetchToolRow(id);
  if (!row) return false;

  const currentQuantity = Math.max(toQuantity(row.quantity), 1);
  const requested = quantity === undefined ? currentQuantity : Math.max(toQuantity(quantity), 1);
  const returnedQuantity = Math.min(requested, currentQuantity);
  const remainingQuantity = currentQuantity - returnedQuantity;
  const previousWorker = row.borrowed_by || row.holder || "";
  const returnDate = new Date().toISOString();

  if (remainingQuantity > 0) {
    const { error: insertError } = await supabase.from("tools").insert({
      ...stripRowIdentity(row),
      quantity: String(returnedQuantity),
      holder: "",
      borrowed_by: "",
      location: "Warehouse",
      status: "Available",
      return_date: returnDate,
    });
    if (insertError) {
      console.error("cloudReturnTool insert error:", insertError.message);
      return false;
    }

    const { error: updateError } = await supabase
      .from("tools")
      .update({ quantity: String(remainingQuantity), status: "In Use" })
      .eq("id", id);
    if (updateError) {
      console.error("cloudReturnTool update error:", updateError.message);
      return false;
    }
  } else {
    const { error } = await supabase
      .from("tools")
      .update({
        status: "Available",
        holder: "",
        borrowed_by: "",
        location: "Warehouse",
        return_date: returnDate,
      })
      .eq("id", id);
    if (error) {
      console.error("cloudReturnTool error:", error.message);
      return false;
    }
  }

  await cloudInsertHistoryLog({
    type: "RETURN",
    toolName: row.name || "",
    quantity: String(returnedQuantity),
    workerName: previousWorker,
    location: "Warehouse",
    message: `${row.name || "Tool"} x${returnedQuantity} returned from ${previousWorker || "worker"}`,
  });
  return true;
};

// Delete tool → διαγράφει γραμμή από Supabase
export const cloudDeleteTool = async (id: string): Promise<boolean> => {
  if (!isCloudToolId(id)) return true;

  const row = await fetchToolRow(id);

  const { error } = await supabase.from("tools").delete().eq("id", id);

  if (error) {
    console.error("cloudDeleteTool error:", error.message);
    return false;
  }

  if (row) {
    await cloudInsertHistoryLog({
      type: "DELETE",
      toolName: row.name || "",
      quantity: String(row.quantity || ""),
      workerName: row.borrowed_by || row.holder || "",
      location: row.location || "",
      message: `${row.name || "Tool"} deleted`,
    });
  }
  return true;
};

// Update quantity → ενημερώνει μόνο το quantity
export const cloudUpdateToolQuantity = async (id: string, quantity: string): Promise<boolean> => {
  if (!isCloudToolId(id)) return true;

  const { error } = await supabase.from("tools").update({ quantity }).eq("id", id);

  if (error) {
    console.error("cloudUpdateToolQuantity error:", error.message);
    return false;
  }
  return true;
};

export const cloudUpdateToolStatus = async (id: string, status: string): Promise<boolean> => {
  if (!isCloudToolId(id)) return true;

  const { error } = await supabase.from("tools").update({ status }).eq("id", id);

  if (error) {
    console.error("cloudUpdateToolStatus error:", error.message);
    return false;
  }
  return true;
};
