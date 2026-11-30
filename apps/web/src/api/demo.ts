import type {
  Book, ClubApi, ClubEvent, CommentRow, HiddenReason, Member, Post, Profile, ReactionKind, Role,
} from "./types";

const KEY = "clube:demo-user";
const uid = () => crypto.randomUUID();
const delay = <T,>(v: T): Promise<T> => Promise.resolve(structuredClone(v));
const fail = (msg: string): never => { throw new Error(msg); };

interface DemoComment {
  id: string; postId: string; parentId: string | null; depth: number; createdAt: string; body: string;
  authorId: string; likes: Set<string>; hidden: null | { reason: HiddenReason; by: string; at: string };
}

const iso = (days: number, h = 19) => {
  const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return d.toISOString();
};

export function createDemoApi(): ClubApi {
  const users: Profile[] = [
    { id: "u-admin", name: "Helena (admin)", email: "admin@clube.demo", role: "admin" },
    { id: "u-mod", name: "Caio (moderador)", email: "moderador@clube.demo", role: "moderator" },
    { id: "u-ana", name: "Ana Leitora", email: "ana@clube.demo", role: "reader" },
    { id: "u-bia", name: "Bia Leitora", email: "bia@clube.demo", role: "reader" },
  ];
  const pending: { email: string; role: Role }[] = [];
  const month = new Date(); month.setDate(1);
  let book: Book = {
    id: uid(), title: "Dom Casmurro", author: "Machado de Assis", totalChapters: 148,
    month: month.toISOString().slice(0, 10),
  };
  const events: ClubEvent[] = [
    { id: uid(), kind: "meeting", title: "Encontro: primeira metade", startsAt: iso(6), location: "Café Livraria Central", description: "Vamos até o capítulo 70." },
    { id: uid(), kind: "social", title: "Confraternização de fim de ano", startsAt: iso(20, 20), location: "Casa da Helena", description: "Cada um leva um prato." },
  ];
  const posts: { id: string; authorId: string; title: string; body: string; createdAt: string; reactions: Map<string, Set<ReactionKind>> }[] = [
    { id: "p1", authorId: "u-admin", title: "Bem-vindos ao livro do mês", body: "Este mês leremos Dom Casmurro. Ritmo sugerido: 5 capítulos por dia. Comentem sem spoilers!", createdAt: iso(-3, 10), reactions: new Map([["u-ana", new Set<ReactionKind>(["love"])]]) },
    { id: "p2", authorId: "u-mod", title: "Regras de convivência", body: "Respeito sempre. Comentários com spoilers serão ocultados pela moderação.", createdAt: iso(-10, 9), reactions: new Map() },
  ];
  const t0 = Date.now() - 36e5;
  const comments: DemoComment[] = [
    { id: "c1", postId: "p1", parentId: null, depth: 0, createdAt: new Date(t0).toISOString(), body: "Já comecei! Adorei a abertura.", authorId: "u-ana", likes: new Set(["u-bia"]), hidden: null },
    { id: "c2", postId: "p1", parentId: "c1", depth: 1, createdAt: new Date(t0 + 6e4).toISOString(), body: "Também! Capitu é fascinante.", authorId: "u-bia", likes: new Set(), hidden: null },
    { id: "c3", postId: "p1", parentId: null, depth: 0, createdAt: new Date(t0 + 12e4).toISOString(), body: "Na verdade ela trai ele no final...", authorId: "u-bia", likes: new Set(), hidden: { reason: "spoiler", by: "u-mod", at: new Date(t0 + 18e4).toISOString() } },
  ];

  const me = (): Profile => {
    const id = localStorage.getItem(KEY);
    return users.find((u) => u.id === id) ?? fail("Não autenticado");
  };
  const isStaff = (p: Profile) => p.role !== "reader";
  const name = (id: string | null) => users.find((u) => u.id === id)?.name ?? null;

  const toPost = (p: (typeof posts)[number]): Post => {
    const counts: Record<ReactionKind, number> = { love: 0, laugh: 0, thought: 0, shock: 0 };
    p.reactions.forEach((set) => set.forEach((k) => counts[k]++));
    const user = localStorage.getItem(KEY) ?? "";
    return {
      id: p.id, authorId: p.authorId, authorName: name(p.authorId) ?? "?", title: p.title, body: p.body,
      createdAt: p.createdAt, reactions: counts, myReactions: [...(p.reactions.get(user) ?? [])],
      commentCount: comments.filter((c) => c.postId === p.id && !c.hidden).length,
    };
  };

  return {
    mode: "demo",
    getProfile: async () => {
      const u = users.find((x) => x.id === localStorage.getItem(KEY));
      return delay(u ?? null);
    },
    signIn: async (email) => {
      const u = users.find((x) => x.email === email.trim().toLowerCase()) ?? fail("E-mail ou senha incorretos");
      localStorage.setItem(KEY, u.id);
      return delay(u);
    },
    signOut: async () => localStorage.removeItem(KEY),
    acceptInvite: async ({ name: n }) => {
      const p = pending.shift() ?? fail("Convite inválido ou expirado");
      const u: Profile = { id: uid(), name: n, email: p.email, role: p.role };
      users.push(u);
      localStorage.setItem(KEY, u.id);
      return delay(u);
    },

    listMembers: async () => {
      if (me().role !== "admin") fail("Apenas administradores");
      const active: Member[] = users.map((u) => ({ ...u, status: "active" as const }));
      const wait: Member[] = pending.map((p) => ({ id: `pending:${p.email}`, name: "", email: p.email, role: p.role, status: "pending" }));
      return delay([...active, ...wait]);
    },
    inviteMember: async (email, role) => {
      if (me().role !== "admin") fail("Apenas administradores");
      const e = email.trim().toLowerCase();
      if (users.some((u) => u.email === e) || pending.some((p) => p.email === e)) fail("Esse e-mail já foi convidado");
      pending.push({ email: e, role });
    },
    resendInvite: async () => { if (me().role !== "admin") fail("Apenas administradores"); },
    cancelInvite: async (email) => {
      if (me().role !== "admin") fail("Apenas administradores");
      const i = pending.findIndex((p) => p.email === email);
      if (i >= 0) pending.splice(i, 1);
    },
    setMemberRole: async (id, role) => {
      if (me().role !== "admin") fail("Apenas administradores");
      if (id === me().id) fail("Não é possível alterar o próprio perfil");
      const u = users.find((x) => x.id === id) ?? fail("Membro não encontrado");
      u.role = role;
    },
    removeMember: async (id) => {
      if (me().role !== "admin") fail("Apenas administradores");
      if (id === me().id) fail("Não é possível remover a si mesmo");
      const i = users.findIndex((x) => x.id === id);
      if (i >= 0) users.splice(i, 1);
    },

    getCurrentBook: () => delay(book),
    setCurrentBook: async (input) => {
      if (me().role !== "admin") fail("Apenas administradores");
      book = { ...book, ...input, id: uid() };
      return delay(book);
    },

    listEvents: () => delay([...events].sort((a, b) => a.startsAt.localeCompare(b.startsAt))),
    createEvent: async (input) => {
      if (!isStaff(me())) fail("Sem permissão");
      const ev = { ...input, id: uid() };
      events.push(ev);
      return delay(ev);
    },

    listPosts: () => delay(posts.map(toPost).sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    getPost: async (id) => {
      const p = posts.find((x) => x.id === id);
      return delay(p ? toPost(p) : null);
    },
    createPost: async (input) => {
      const u = me();
      if (!isStaff(u)) fail("Sem permissão");
      const p = { id: uid(), authorId: u.id, ...input, createdAt: new Date().toISOString(), reactions: new Map<string, Set<ReactionKind>>() };
      posts.unshift(p);
      return delay(toPost(p));
    },
    toggleReaction: async (postId, kind) => {
      const u = me();
      const p = posts.find((x) => x.id === postId) ?? fail("Post não encontrado");
      const set = p.reactions.get(u.id) ?? new Set<ReactionKind>();
      if (set.has(kind)) set.delete(kind); else set.add(kind);
      p.reactions.set(u.id, set);
    },

    listComments: async (postId) => {
      const u = me();
      const staff = isStaff(u);
      const rows: CommentRow[] = comments.filter((c) => c.postId === postId).map((c) => {
        const visible = !c.hidden || staff;
        return {
          id: c.id, postId, parentId: c.parentId, depth: c.depth, createdAt: c.createdAt,
          isHidden: !!c.hidden, body: visible ? c.body : null, authorId: visible ? c.authorId : null,
          authorName: visible ? name(c.authorId) : null, likes: c.likes.size, likedByMe: c.likes.has(u.id),
          hiddenReason: staff ? c.hidden?.reason ?? null : null, hiddenByName: staff && c.hidden ? name(c.hidden.by) : null,
          hiddenAt: staff ? c.hidden?.at ?? null : null,
        };
      });
      return delay(rows);
    },
    addComment: async ({ postId, body, parentId }) => {
      const u = me();
      const parent = parentId ? comments.find((c) => c.id === parentId) ?? fail("Comentário pai inválido") : null;
      if (parent && parent.depth >= 2) fail("Limite de 2 níveis de resposta");
      comments.push({ id: uid(), postId, parentId, depth: parent ? parent.depth + 1 : 0, createdAt: new Date().toISOString(), body, authorId: u.id, likes: new Set(), hidden: null });
    },
    toggleCommentLike: async (id) => {
      const u = me();
      const c = comments.find((x) => x.id === id) ?? fail("Comentário não encontrado");
      if (c.likes.has(u.id)) c.likes.delete(u.id); else c.likes.add(u.id);
    },
    setCommentHidden: async (id, hide, reason) => {
      const u = me();
      if (!isStaff(u)) fail("Sem permissão");
      const c = comments.find((x) => x.id === id) ?? fail("Comentário não encontrado");
      if (hide) {
        c.hidden = { reason: reason ?? fail("Motivo obrigatório"), by: u.id, at: new Date().toISOString() };
      } else c.hidden = null;
    },
    deleteComment: async (id) => {
      if (me().role !== "admin") fail("Apenas administradores");
      const gone = new Set([id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const c of comments) if (c.parentId && gone.has(c.parentId) && !gone.has(c.id)) { gone.add(c.id); grew = true; }
      }
      for (let i = comments.length - 1; i >= 0; i--) if (gone.has(comments[i].id)) comments.splice(i, 1);
    },
  };
}
