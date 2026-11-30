import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Spinner } from "@/components/atoms/Spinner";
import { EmptyState } from "@/components/molecules/EmptyState";
import { CommentThread } from "@/components/organisms/CommentThread";
import { ReactionBar } from "@/components/organisms/ReactionBar";
import { useAuth } from "@/features/auth/AuthProvider";
import { usePost } from "@/features/posts/hooks";
import { fmtDate } from "@/lib/format";

export default function PostPage() {
  const { id = "" } = useParams();
  const { profile } = useAuth();
  const { data: post, isLoading } = usePost(id);
  if (isLoading) return <Spinner />;
  if (!post || !profile) return <EmptyState text="Post não encontrado." />;
  return (
    <article className="flex flex-col gap-4">
      <Link to="/feed" className="inline-flex min-h-touch items-center gap-1 text-sm text-primary"><ArrowLeft className="h-4 w-4" aria-hidden /> Voltar ao feed</Link>
      <header>
        <h1 className="text-3xl font-semibold">{post.title}</h1>
        <p className="text-sm text-muted-foreground">{post.authorName} · {fmtDate(post.createdAt)}</p>
      </header>
      <p className="whitespace-pre-wrap">{post.body}</p>
      <ReactionBar post={post} />
      <CommentThread postId={post.id} role={profile.role} />
    </article>
  );
}
