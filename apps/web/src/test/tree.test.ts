import { buildCommentTree } from "@/features/comments/tree";
import { can } from "@/features/auth/permissions";
import type { CommentRow } from "@/api/types";

const row = (id: string, parentId: string | null, depth: number, t: string): CommentRow => ({
  id, postId: "p", parentId, depth, createdAt: t, isHidden: false, body: id, authorId: "u", authorName: "U",
  likes: 0, likedByMe: false, hiddenReason: null, hiddenByName: null, hiddenAt: null,
});

describe("buildCommentTree", () => {
  it("aninha respostas em até 3 camadas e ordena por data", () => {
    const tree = buildCommentTree([
      row("c", "b", 2, "2026-01-01T00:03"),
      row("b", "a", 1, "2026-01-01T00:02"),
      row("a", null, 0, "2026-01-01T00:01"),
      row("d", null, 0, "2026-01-01T00:04"),
    ]);
    expect(tree.map((n) => n.id)).toEqual(["a", "d"]);
    expect(tree[0].replies[0].replies[0].id).toBe("c");
  });
  it("trata órfão como raiz", () => {
    expect(buildCommentTree([row("x", "missing", 1, "2026-01-01")]).length).toBe(1);
  });
});

describe("permissões", () => {
  it("só admin troca livro, exclui comentário e gerencia membros", () => {
    for (const fn of [can.changeBook, can.deleteComments, can.manageMembers]) {
      expect([fn("admin"), fn("moderator"), fn("reader")]).toEqual([true, false, false]);
    }
  });
  it("staff cria eventos, posts e oculta comentários", () => {
    for (const fn of [can.createEvents, can.publishPosts, can.hideComments]) {
      expect([fn("admin"), fn("moderator"), fn("reader")]).toEqual([true, true, false]);
    }
  });
});
