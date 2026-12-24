// delete-entry: deletes one of the caller's entries AND its photo, video or voice file.
// Owner: Theeksha. Called by deleteEntry() in src/lib/api.
//
// Why a server function: a locked file can't be read by anyone, and Supabase Storage needs read
// permission to delete through the app. So the database checks ownership (delete_entry), and
// this function then removes the file with admin rights. The entry's contents are never returned.

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") return Response.json({ error: "Use POST." }, { status: 405 });

    let id: unknown;
    try {
      ({ id } = await req.json());
    } catch {
      return Response.json({ error: "Missing entry id." }, { status: 400 });
    }
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) {
      return Response.json({ error: "Missing entry id." }, { status: 400 });
    }

    // Runs as the caller, so the database's ownership check applies.
    const { data: mediaPath, error } = await ctx.supabase.rpc("delete_entry", { p_id: id });
    if (error) {
      return Response.json({ error: "That entry was already deleted or is not yours." }, { status: 404 });
    }

    if (typeof mediaPath === "string" && mediaPath.startsWith(`${ctx.userClaims?.id}/`)) {
      const { error: removeError } = await ctx.supabaseAdmin.storage.from("media").remove([mediaPath]);
      // The entry is already gone, so nobody can open the file even if removing it failed.
      if (removeError) console.error("delete-entry: file not removed", removeError.message);
    }

    return Response.json({ ok: true });
  }),
};
