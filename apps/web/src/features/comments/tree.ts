import type { CommentRow } from "@/api/types";

export interface CommentNode extends CommentRow {
  replies: CommentNode[];
}

/** Monta a árvore (máx. 2 níveis de resposta) a partir de linhas planas, em ordem cronológica. */
export function buildCommentTree(rows: CommentRow[]): CommentNode[] {
  const byId = new Map<string, CommentNode>();
  const sorted = [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const r of sorted) byId.set(r.id, { ...r, replies: [] });
  const roots: CommentNode[] = [];
  for (const node of byId.values()) {
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    if (parent) parent.replies.push(node);
    else roots.push(node);
  }
  return roots;
}
