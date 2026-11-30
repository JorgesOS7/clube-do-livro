import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { EmptyState } from "@/components/molecules/EmptyState";
import { PageHeader } from "@/components/molecules/PageHeader";
import { PostCard } from "@/components/organisms/PostCard";
import { usePosts } from "@/features/posts/hooks";

export default function Posts() {
  const { data, isLoading } = usePosts();
  return (
    <>
      <PageHeader title="Posts" action={<Button size="sm" asChild><Link to="/painel/posts/novo"><Plus className="h-4 w-4" aria-hidden /> Novo post</Link></Button>} />
      {isLoading ? <Spinner /> : data?.length ? data.map((p) => <PostCard key={p.id} post={p} to={`/posts/${p.id}`} />) : <EmptyState text="Nenhum post publicado." />}
    </>
  );
}
