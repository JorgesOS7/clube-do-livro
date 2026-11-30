import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  Book, ClubApi, ClubEvent, CommentRow, Member, Post, Profile, ReactionKind, Role,
} from "./types";

const must = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
};
const noErr = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); };

export function createSupabaseApi(url: string, anonKey: string): ClubApi {
  const sb: SupabaseClient = createClient(url, anonKey);

  const fetchProfile = async (): Promise<Profile | null> => {
    const { data: s } = await sb.auth.getSession();
    if (!s.session) return null;
    const { data } = await sb.from("profiles").select("id,name,email,role").eq("id", s.session.user.id).maybeSingle();
    return data ? { id: data.id, name: data.name, email: data.email, role: data.role } : null;
  };
  const requireProfile = async () => (await fetchProfile()) ?? Promise.reject(new Error("Não autenticado"));

  const manage = async (body: Record<string, unknown>) => {
    const { data, error } = await sb.functions.invoke("manage-members", {
      body: { ...body, redirectTo: `${window.location.origin}/convite` },
    });
    if (error) throw new Error(error.message);
    if (data?.error) throw new Error(data.error);
  };

  const mapPost = (p: any, myId: string): Post => {
    const counts: Record<ReactionKind, number> = { love: 0, laugh: 0, thought: 0, shock: 0 };
    const mine: ReactionKind[] = [];
    for (const r of p.reactions ?? []) { counts[r.kind as ReactionKind]++; if (r.user_id === myId) mine.push(r.kind); }
    return {
      id: p.id, authorId: p.author_id, authorName: p.author?.name ?? "?", title: p.title, body: p.body,
      createdAt: p.created_at, reactions: counts, myReactions: mine,
      commentCount: p.comments?.[0]?.count ?? 0,
    };
  };
  const postSelect = "id,author_id,title,body,created_at,author:profiles!posts_author_id_fkey(name),reactions(kind,user_id),comments(count)";
  const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10); };
  const mapBook = (b: any): Book => ({ id: b.id, title: b.title, author: b.author, totalChapters: b.total_chapters, month: b.month });

  return {
    mode: "supabase",
    getProfile: fetchProfile,
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error("E-mail ou senha incorretos");
      return requireProfile();
    },
    async signOut() { await sb.auth.signOut(); },
    async acceptInvite({ name, password }) {
      const { error } = await sb.auth.updateUser({ password, data: { name } });
      if (error) throw new Error(error.message);
      const p = await requireProfile();
      noErr(await sb.from("profiles").update({ name, status: "active" }).eq("id", p.id));
      return { ...p, name };
    },

    async listMembers() {
      // Convite pendente = perfil criado pelo convite que ainda não definiu senha (status 'invited').
      const profiles = must(await sb.from("profiles").select("id,name,email,role,status").order("name"));
      return (profiles as any[]).map((p): Member => ({
        id: p.id, name: p.name, email: p.email, role: p.role, status: p.status === "invited" ? "pending" : "active",
      }));
    },
    inviteMember: (email, role) => manage({ action: "invite", email, role }),
    async resendInvite(email) {
      const { data } = await sb.from("profiles").select("role").eq("email", email).single();
      return manage({ action: "resend", email, role: data?.role ?? "reader" });
    },
    cancelInvite: (email) => manage({ action: "cancel", email }),
    async setMemberRole(id, role: Role) { noErr(await sb.rpc("set_member_role", { target: id, new_role: role })); },
    removeMember: (id) => manage({ action: "remove", userId: id }),

    async getCurrentBook() {
      const d = await sb.from("books").select("*").eq("month", monthStart()).maybeSingle();
      return d.data ? mapBook(d.data) : null;
    },
    async setCurrentBook(input) {
      const row = { title: input.title, author: input.author, total_chapters: input.totalChapters, month: monthStart() };
      return mapBook(must(await sb.from("books").upsert(row, { onConflict: "month" }).select().single()));
    },

    async listEvents() {
      const d = must(await sb.from("events").select("*").order("starts_at"));
      return (d as any[]).map((e): ClubEvent => ({ id: e.id, kind: e.kind, title: e.title, startsAt: e.starts_at, location: e.location, description: e.description }));
    },
    async createEvent(input) {
      const p = await requireProfile();
      const e: any = must(await sb.from("events").insert({
        kind: input.kind, title: input.title, starts_at: input.startsAt, location: input.location,
        description: input.description, created_by: p.id,
      }).select().single());
      return { id: e.id, kind: e.kind, title: e.title, startsAt: e.starts_at, location: e.location, description: e.description };
    },

    async listPosts() {
      const p = await requireProfile();
      const d = must(await sb.from("posts").select(postSelect).order("created_at", { ascending: false }));
      return (d as any[]).map((x) => mapPost(x, p.id));
    },
    async getPost(id) {
      const p = await requireProfile();
      const d = await sb.from("posts").select(postSelect).eq("id", id).maybeSingle();
      return d.data ? mapPost(d.data, p.id) : null;
    },
    async createPost(input) {
      const p = await requireProfile();
      const row: any = must(await sb.from("posts").insert({ ...input, author_id: p.id }).select(postSelect).single());
      return mapPost(row, p.id);
    },
    async toggleReaction(postId, kind) {
      const p = await requireProfile();
      const key = { post_id: postId, user_id: p.id, kind };
      const ex = await sb.from("reactions").select("kind").match(key).maybeSingle();
      noErr(ex.data ? await sb.from("reactions").delete().match(key) : await sb.from("reactions").insert(key));
    },

    async listComments(postId) {
      const d = must(await sb.from("comment_feed").select("*").eq("post_id", postId).order("created_at"));
      const rows = d as any[];
      const ids = [...new Set(rows.flatMap((r) => [r.author_id, r.hidden_by]).filter(Boolean))];
      const names = new Map<string, string>();
      if (ids.length) {
        for (const p of (must(await sb.from("profiles").select("id,name").in("id", ids)) as any[])) names.set(p.id, p.name);
      }
      return rows.map((r): CommentRow => ({
        id: r.id, postId: r.post_id, parentId: r.parent_id, depth: r.depth, createdAt: r.created_at,
        isHidden: r.is_hidden, body: r.body, authorId: r.author_id, authorName: names.get(r.author_id) ?? null,
        likes: Number(r.likes), likedByMe: r.liked_by_me, hiddenReason: r.hidden_reason,
        hiddenByName: names.get(r.hidden_by) ?? null, hiddenAt: r.hidden_at,
      }));
    },
    async addComment({ postId, body, parentId }) {
      const p = await requireProfile();
      noErr(await sb.from("comments").insert({ post_id: postId, body, parent_id: parentId, author_id: p.id }));
    },
    async toggleCommentLike(commentId) {
      const p = await requireProfile();
      const key = { comment_id: commentId, user_id: p.id };
      const ex = await sb.from("comment_likes").select("user_id").match(key).maybeSingle();
      noErr(ex.data ? await sb.from("comment_likes").delete().match(key) : await sb.from("comment_likes").insert(key));
    },
    async setCommentHidden(commentId, hide, reason) {
      noErr(await sb.rpc("set_comment_hidden", { comment: commentId, hide, reason: reason ?? null }));
    },
    async deleteComment(commentId) { noErr(await sb.from("comments").delete().eq("id", commentId)); },
  };
}
