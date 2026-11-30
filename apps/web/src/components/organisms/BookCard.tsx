import { BookOpen } from "lucide-react";
import type { Book } from "@/api";
import { Card } from "@/components/atoms/Card";
import { fmtMonth } from "@/lib/format";

export function BookCard({ book }: { book: Book | null | undefined }) {
  if (!book) return <Card><p className="text-sm text-muted-foreground">Nenhum livro definido para este mês.</p></Card>;
  return (
    <Card className="flex gap-4 bg-primary-soft">
      <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-btn bg-primary text-primary-foreground"><BookOpen aria-hidden /></div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary-soft-foreground">Livro de {fmtMonth(book.month)}</p>
        <h2 className="font-serif text-xl font-semibold text-primary-soft-foreground">{book.title}</h2>
        <p className="text-sm text-primary-soft-foreground">{book.author}{book.totalChapters ? ` · ${book.totalChapters} capítulos` : ""}</p>
      </div>
    </Card>
  );
}
