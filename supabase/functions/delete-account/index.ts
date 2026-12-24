// delete-account: permanently deletes the caller's account, everything in it, and all their media.
// Owner: Theeksha. Called by deleteAccount() in src/lib/api.
//
// 1. Removes every file in the caller's media folder (admin rights, because locked files can't
//    be read or deleted any other way).
// 2. Deletes the login account. The database then deletes their profile, capsules, entries,
//    predictions, check-ins, friendships, shares and blocks automatically. Reports stay for the
//    team to review, with the person's id cleared.

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

const BUCKET = "media";
const PAGE = 1000;

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") return Response.json({ error: "Use POST." }, { status: 405 });

    const userId = ctx.userClaims?.id;
    if (!userId) return Response.json({ error: "Please sign in first." }, { status: 401 });

    const storage = ctx.supabaseAdmin.storage.from(BUCKET);

    // Remove every file in media/<userId>/, a page at a time.
    for (;;) {
      const { data: files, error } = await storage.list(userId, { limit: PAGE });
      if (error) {
        console.error("delete-account: list failed", error.message);
        return Response.json({ error: "Couldn't delete your files. Please try again." }, { status: 500 });
      }
      if (!files || files.length === 0) break;
      const paths = files.map((f) => `${userId}/${f.name}`);
      const { error: removeError } = await storage.remove(paths);
      if (removeError) {
        console.error("delete-account: remove failed", removeError.message);
        return Response.json({ error: "Couldn't delete your files. Please try again." }, { status: 500 });
      }
      if (files.length < PAGE) break;
    }

    // Delete the account; the database removes everything that belongs to it.
    const { error: deleteError } = await ctx.supabaseAdmin.auth.admin.deleteUser(userId);
    if (deleteError) {
      console.error("delete-account: deleteUser failed", deleteError.message);
      return Response.json({ error: "Couldn't delete your account. Please try again." }, { status: 500 });
    }

    return Response.json({ ok: true });
  }),
};
