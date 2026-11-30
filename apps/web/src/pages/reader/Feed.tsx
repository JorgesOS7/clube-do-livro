import { BookCard } from "@/components/organisms/BookCard";
import { PostCard } from "@/components/organisms/PostCard";
import { EmptyState } from "@/components/molecules/EmptyState";
import { PageHeader } from "@/components/molecules/PageHeader";
import { Spinner } from "@/components/atoms/Spinner";
import { useCurrentBook } from "@/features/books/hooks";
import { usePosts } from "@/features/posts/hooks";
import { useEvents } from "@/features/events/hooks";
import { EventList } from "@/components/organisms/EventList";

export default function Feed() {
  const book = useCurrentBook();
  const posts = usePosts();
  const events = useEvents();
  const next = (events.data ?? []).filter((e) => new Date(e.startsAt) > new Date()).slice(0, 1);
  return (
    <>
      <PageHeader title="Feed" />
      <BookCard book={book.data} />
      {next.length > 0 && <section aria-label="Próximo encontro" className="flex flex-col gap-2"><h2 className="text-lg font-semibold">Próximo encontro</h2><EventList events={next} /></section>}
      <section aria-label="Publicações" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Publicações</h2>
        {posts.isLoading ? <Spinner /> : posts.data?.length ? posts.data.map((p) => <PostCard key={p.id} post={p} to={`/posts/${p.id}`} />) : <EmptyState text="Nenhuma publicação ainda." />}
      </section>
    </>
  );
}
