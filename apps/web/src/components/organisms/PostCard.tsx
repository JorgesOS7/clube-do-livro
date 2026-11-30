import { MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import type { Post } from "@/api";
import { Card } from "@/components/atoms/Card";
import { fmtDate } from "@/lib/format";

export function PostCard({ post, to }: { post: Post; to: string }) {
  return (
    <Card>
      <Link to={to} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <h3 className="font-serif text-lg font-semibold">{post.title}</h3>
        <p className="text-xs text-muted-foreground">{post.authorName} · {fmtDate(post.createdAt)}</p>
        <p className="mt-2 line-clamp-3 text-sm">{post.body}</p>
        <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground"><MessageCircle className="h-4 w-4" aria-hidden />{post.commentCount} comentários</p>
      </Link>
    </Card>
  );
}
