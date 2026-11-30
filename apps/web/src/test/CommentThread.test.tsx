import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CommentRow, Role } from "@/api";

const { fake } = vi.hoisted(() => ({
  fake: {
    listComments: vi.fn(),
    addComment: vi.fn(),
    toggleCommentLike: vi.fn(),
    setCommentHidden: vi.fn(),
    deleteComment: vi.fn(),
  },
}));
vi.mock("@/api", () => ({ api: fake }));

import { CommentThread } from "@/components/organisms/CommentThread";

const row = (over: Partial<CommentRow>): CommentRow => ({
  id: "c1", postId: "p1", parentId: null, depth: 0, createdAt: "2026-11-01T12:00:00Z",
  isHidden: false, body: "Comentário visível", authorId: "u1", authorName: "Ana",
  likes: 0, likedByMe: false, hiddenReason: null, hiddenByName: null, hiddenAt: null, ...over,
});

const hiddenRow = (role: Role) =>
  row({
    id: "c2", isHidden: true, authorName: "Beto",
    body: role === "reader" ? null : "Conteúdo oculto secreto",
    hiddenReason: "spoiler", hiddenByName: "Moderadora", hiddenAt: "2026-11-02T10:00:00Z",
  });

function setup(role: Role, rows: CommentRow[]) {
  fake.listComments.mockResolvedValue(rows);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <CommentThread postId="p1" role={role} />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.setCommentHidden.mockResolvedValue(undefined);
});

describe("CommentThread", () => {
  it("leitor vê só o aviso do comentário oculto, sem motivo nem ações de moderação", async () => {
    setup("reader", [row({}), hiddenRow("reader")]);
    expect(await screen.findByText("Comentário ocultado pela moderação")).toBeInTheDocument();
    expect(screen.queryByText(/Motivo:/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reexibir" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ocultar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Excluir/ })).not.toBeInTheDocument();
  });

  it("moderador vê motivo e autor da moderação, revela o conteúdo e não pode excluir", async () => {
    const user = setup("moderator", [row({}), hiddenRow("moderator")]);
    expect(await screen.findByText(/Motivo: Spoiler · por Moderadora/)).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo oculto secreto")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ver conteúdo" }));
    expect(await screen.findByText("Conteúdo oculto secreto")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Excluir/ })).not.toBeInTheDocument();
  });

  it("moderador reexibe um comentário oculto", async () => {
    const user = setup("moderator", [hiddenRow("moderator")]);
    await user.click(await screen.findByRole("button", { name: "Reexibir" }));
    expect(fake.setCommentHidden).toHaveBeenCalledWith("c2", false);
  });

  it("moderador oculta um comentário escolhendo o motivo", async () => {
    const user = setup("moderator", [row({})]);
    await user.click(await screen.findByRole("button", { name: /Ocultar/ }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Spoiler" }));
    expect(fake.setCommentHidden).toHaveBeenCalledWith("c1", true, "spoiler");
  });

  it("somente admin vê o botão de excluir", async () => {
    setup("admin", [row({})]);
    expect(await screen.findByRole("button", { name: /Excluir/ })).toBeInTheDocument();
  });

  it("envia um novo comentário", async () => {
    fake.addComment.mockResolvedValue(undefined);
    const user = setup("reader", []);
    await user.type(await screen.findByLabelText("Escreva um comentário"), "Adorei o capítulo");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(fake.addComment).toHaveBeenCalledWith({ postId: "p1", body: "Adorei o capítulo", parentId: null });
  });
});
