// Edge Function: gestão de membros com a service role. Apenas admin pode chamar.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: userData } = await caller.auth.getUser();
  if (!userData.user) return json({ error: "Não autenticado" }, 401);
  const { data: me } = await admin.from("profiles").select("role").eq("id", userData.user.id).single();
  if (me?.role !== "admin") return json({ error: "Apenas administradores" }, 403);

  const { action, email, role, userId, redirectTo } = await req.json();

  switch (action) {
    case "invite":
    case "resend": {
      if (!["reader", "moderator"].includes(role)) return json({ error: "Perfil inválido" }, 400);
      const mail = String(email).toLowerCase();
      if (action === "resend") {
        // Só quem ainda não aceitou: remove o usuário pendente para gerar um novo link.
        const { data: p } = await admin.from("profiles").select("id,status").eq("email", mail).maybeSingle();
        if (!p || p.status !== "invited") return json({ error: "Convite não está pendente" }, 400);
        await admin.auth.admin.deleteUser(p.id);
      }
      const { error: invErr } = await admin.from("invites").upsert(
        { email: mail, role, invited_by: userData.user.id, accepted_at: null,
          expires_at: new Date(Date.now() + 7 * 864e5).toISOString() },
        { onConflict: "email" },
      );
      if (invErr) return json({ error: invErr.message }, 400);
      const { error } = await admin.auth.admin.inviteUserByEmail(mail, { redirectTo });
      if (error) {
        await admin.from("invites").delete().eq("email", mail);
        return json({ error: error.message }, 400);
      }
      return json({ ok: true });
    }
    case "cancel": {
      const mail = String(email).toLowerCase();
      const { data: p } = await admin.from("profiles").select("id,status").eq("email", mail).maybeSingle();
      if (p && p.status !== "invited") return json({ error: "A pessoa já aceitou o convite" }, 400);
      if (p) await admin.auth.admin.deleteUser(p.id);
      await admin.from("invites").delete().eq("email", mail);
      return json({ ok: true });
    }
    case "remove": {
      if (userId === userData.user.id) return json({ error: "Não é possível remover a si mesmo" }, 400);
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }
    default:
      return json({ error: "Ação desconhecida" }, 400);
  }
});
