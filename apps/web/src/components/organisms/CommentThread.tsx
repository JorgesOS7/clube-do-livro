import { useState } from "react";
import { EyeOff, Heart, MessageCircle, Trash2 } from "lucide-react";
import type { HiddenReason, Role } from "@/api";
import { Button } from "@/components/atoms/Button";
import { Textarea } from "@/components/atoms/Input";
import { Modal } from "@/components/molecules/Modal";
import { can } from "@/features/auth/permissions";
import { buildCommentTree, type CommentNode } from "@/features/comments/tree";
import { useCommentActions, useComments } from "@/features/comments/hooks";
import { fmtDateTime } from "@/lib/format";
import { Spinner } from "@/components/atoms/Spinner";
import { cn } from "@/lib/utils";

const REASONS: { value: HiddenReason; label: string }[] = [
  { value: "spoiler", label: "Spoiler" },
  { value: "offensive", label: "Ofensivo" },
  { value: "off_topic", label: "Fora do tema" },
];
const reasonLabel = (r: HiddenReason | null) => REASONS.find((x) => x.value === r)?.label ?? "";

export function CommentThread({ postId, role }: { postId: string; role: Role }) {
  const { data, isLoading } = useComments(postId);
  const actions = useCommentActions(postId);
  const [hiding, setHiding] = useState<string | null>(null);
  const [reveal, setReveal] = useState<Set<string>>(new Set());

  if (isLoading) return <Spinner />;
  const tree = buildCommentTree(data ?? []);

  const render = (n: CommentNode) => (
    <li key={n.id} className={cn(n.depth > 0 && "ml-4 border-l border-border pl-3")}>
      {n.isHidden && (role === "reader" || !reveal.has(n.id)) ? (
        <HiddenComment n={n} role={role} onReveal={() => setReveal(new Set(reveal).add(n.id))} onUnhide={() => actions.unhide.mutate(n.id)} />
      ) : (
        <CommentItem n={n} role={role} actions={actions} onHide={() => setHiding(n.id)} />
      )}
      {n.replies.length > 0 && <ul className="mt-3 flex flex-col gap-3">{n.replies.map(render)}</ul>}
    </li>
  );

  return (
    <section aria-label="Comentários" className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Comentários</h2>
      <NewComment onSubmit={(body) => actions.add.mutateAsync({ body, parentId: null })} placeholder="Escreva um comentário" />
      {tree.length === 0 ? <p className="text-sm text-muted-foreground">Ainda não há comentários.</p> : <ul className="flex flex-col gap-4">{tree.map(render)}</ul>}

      <Modal open={!!hiding} onOpenChange={(o) => !o && setHiding(null)} title="Ocultar comentário" description="Escolha o motivo. O leitor verá apenas que a moderação ocultou o comentário.">
        <div className="flex flex-col gap-2">
          {REASONS.map((r) => (
            <Button key={r.value} variant="outline" block onClick={() => { if (hiding) actions.hide.mutate({ id: hiding, reason: r.value }); setHiding(null); }}>
              {r.label}
            </Button>
          ))}
          <Button variant="ghost" block onClick={() => setHiding(null)}>Cancelar</Button>
        </div>
      </Modal>
    </section>
  );
}

function HiddenComment({ n, role, onReveal, onUnhide }: { n: CommentNode; role: Role; onReveal: () => void; onUnhide: () => void }) {
  const staff = can.hideComments(role);
  return (
    <div className="rounded-btn border border-dashed border-border bg-muted p-3 text-sm">
      <p className="flex items-center gap-2 text-muted-foreground"><EyeOff className="h-4 w-4" aria-hidden /> Comentário ocultado pela moderação</p>
      {staff && (
        <>
          <p className="mt-1 text-xs text-muted-foreground">
            Motivo: {reasonLabel(n.hiddenReason)} · por {n.hiddenByName ?? "?"}{n.hiddenAt ? `, ${fmtDateTime(n.hiddenAt)}` : ""}
          </p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" variant="outline" onClick={onReveal}>Ver conteúdo</Button>
            <Button size="sm" variant="soft" onClick={onUnhide}>Reexibir</Button>
          </div>
        </>
      )}
    </div>
  );
}

function CommentItem({ n, role, actions, onHide }: { n: CommentNode; role: Role; actions: ReturnType<typeof useCommentActions>; onHide: () => void }) {
  const [replying, setReplying] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm"><strong>{n.authorName}</strong> <span className="text-xs text-muted-foreground">{fmtDateTime(n.createdAt)}</span></p>
      {n.isHidden && <p className="text-xs text-primary">Oculto ({reasonLabel(n.hiddenReason)})</p>}
      <p className="whitespace-pre-wrap text-sm">{n.body}</p>
      <div className="flex flex-wrap items-center gap-1">
        <Button size="sm" variant="ghost" aria-pressed={n.likedByMe} onClick={() => actions.like.mutate(n.id)} className={cn(n.likedByMe && "text-primary")}>
          <Heart className={cn("h-4 w-4", n.likedByMe && "fill-current")} aria-hidden /> {n.likes}<span className="sr-only"> curtidas</span>
        </Button>
        {n.depth < 2 && (
          <Button size="sm" variant="ghost" onClick={() => setReplying((v) => !v)}><MessageCircle className="h-4 w-4" aria-hidden /> Responder</Button>
        )}
        {can.hideComments(role) && !n.isHidden && (
          <Button size="sm" variant="ghost" onClick={onHide}><EyeOff className="h-4 w-4" aria-hidden /> Ocultar</Button>
        )}
        {can.deleteComments(role) && (
          <Button size="sm" variant="ghost" onClick={() => confirm("Excluir este comentário e as respostas?") && actions.remove.mutate(n.id)}>
            <Trash2 className="h-4 w-4" aria-hidden /> Excluir
          </Button>
        )}
      </div>
      {replying && <NewComment placeholder="Escreva uma resposta" onSubmit={async (b) => { await actions.add.mutateAsync({ body: b, parentId: n.id }); setReplying(false); }} />}
    </div>
  );
}

function NewComment({ onSubmit, placeholder }: { onSubmit: (b: string) => Promise<unknown>; placeholder: string }) {
  const [v, setV] = useState("");
  return (
    <form className="flex flex-col gap-2" onSubmit={async (e) => { e.preventDefault(); if (!v.trim()) return; await onSubmit(v.trim()); setV(""); }}>
      <Textarea aria-label={placeholder} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      <Button size="sm" type="submit" disabled={!v.trim()}>Enviar</Button>
    </form>
  );
}
