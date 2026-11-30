import type { Post, ReactionKind } from "@/api";
import { useToggleReaction } from "@/features/posts/hooks";
import { cn } from "@/lib/utils";

const ITEMS: { kind: ReactionKind; label: string; icon: string }[] = [
  { kind: "love", label: "Amei", icon: "♥" },
  { kind: "laugh", label: "Risos", icon: "☺" },
  { kind: "thought", label: "Reflexão", icon: "✦" },
  { kind: "shock", label: "Chocado", icon: "!" },
];

export function ReactionBar({ post }: { post: Post }) {
  const toggle = useToggleReaction(post.id);
  return (
    <div role="group" aria-label="Reações" className="flex flex-wrap gap-2">
      {ITEMS.map(({ kind, label, icon }) => {
        const active = post.myReactions.includes(kind);
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={active}
            onClick={() => toggle.mutate(kind)}
            className={cn(
              "inline-flex min-h-touch items-center gap-1.5 rounded-pill border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              active ? "border-primary bg-primary-soft text-primary-soft-foreground" : "border-border bg-card",
            )}
          >
            <span aria-hidden>{icon}</span> {label} <span className="text-muted-foreground">{post.reactions[kind]}</span>
          </button>
        );
      })}
    </div>
  );
}
