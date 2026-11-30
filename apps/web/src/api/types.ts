export type Role = "admin" | "moderator" | "reader";
export type EventKind = "meeting" | "social";
export type ReactionKind = "love" | "laugh" | "thought" | "shock";
export type HiddenReason = "spoiler" | "offensive" | "off_topic";

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** active: já tem conta; pending: convite enviado e ainda não aceito */
  status: "active" | "pending";
}

export interface Book {
  id: string;
  title: string;
  author: string;
  totalChapters: number | null;
  month: string; // yyyy-MM-01
}

export interface ClubEvent {
  id: string;
  kind: EventKind;
  title: string;
  startsAt: string; // ISO
  location: string;
  description: string;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  body: string;
  createdAt: string;
  reactions: Record<ReactionKind, number>;
  myReactions: ReactionKind[];
  commentCount: number;
}

/** Linha plana vinda da API; a árvore é montada no cliente. */
export interface CommentRow {
  id: string;
  postId: string;
  parentId: string | null;
  depth: number;
  createdAt: string;
  isHidden: boolean;
  /** null para leitor quando oculto */
  body: string | null;
  authorId: string | null;
  authorName: string | null;
  likes: number;
  likedByMe: boolean;
  hiddenReason: HiddenReason | null;
  hiddenByName: string | null;
  hiddenAt: string | null;
}

export interface ClubApi {
  readonly mode: "demo" | "supabase";
  getProfile(): Promise<Profile | null>;
  signIn(email: string, password: string): Promise<Profile>;
  signOut(): Promise<void>;
  acceptInvite(input: { name: string; password: string }): Promise<Profile>;

  listMembers(): Promise<Member[]>;
  inviteMember(email: string, role: Exclude<Role, "admin">): Promise<void>;
  resendInvite(email: string): Promise<void>;
  cancelInvite(email: string): Promise<void>;
  setMemberRole(id: string, role: Role): Promise<void>;
  removeMember(id: string): Promise<void>;

  getCurrentBook(): Promise<Book | null>;
  setCurrentBook(input: { title: string; author: string; totalChapters: number | null }): Promise<Book>;

  listEvents(): Promise<ClubEvent[]>;
  createEvent(input: Omit<ClubEvent, "id">): Promise<ClubEvent>;

  listPosts(): Promise<Post[]>;
  getPost(id: string): Promise<Post | null>;
  createPost(input: { title: string; body: string }): Promise<Post>;
  toggleReaction(postId: string, kind: ReactionKind): Promise<void>;

  listComments(postId: string): Promise<CommentRow[]>;
  addComment(input: { postId: string; body: string; parentId: string | null }): Promise<void>;
  toggleCommentLike(commentId: string): Promise<void>;
  setCommentHidden(commentId: string, hide: boolean, reason?: HiddenReason): Promise<void>;
  deleteComment(commentId: string): Promise<void>;
}
