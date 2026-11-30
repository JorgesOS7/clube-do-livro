import { zodResolver } from "@hookform/resolvers/zod";
import { Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/atoms/Button";
import { Card } from "@/components/atoms/Card";
import { Input } from "@/components/atoms/Input";
import { Field } from "@/components/molecules/Field";
import { PageHeader } from "@/components/molecules/PageHeader";
import { BookCard } from "@/components/organisms/BookCard";
import { useAuth } from "@/features/auth/AuthProvider";
import { can } from "@/features/auth/permissions";
import { useCurrentBook, useSetBook } from "@/features/books/hooks";

const schema = z.object({
  title: z.string().trim().min(1, "Informe o título"),
  author: z.string().trim().min(1, "Informe o autor"),
  totalChapters: z.string().optional().refine((v) => !v || /^[1-9]\d*$/.test(v), "Número inválido"),
});
type Values = z.infer<typeof schema>;

export default function Book() {
  const { profile } = useAuth();
  const { data: book } = useCurrentBook();
  const set = useSetBook();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  if (!profile) return null;

  return (
    <>
      <PageHeader title="Livro do mês" />
      <BookCard book={book} />
      {can.changeBook(profile.role) ? (
        <Card>
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={handleSubmit((v) => set.mutate({ title: v.title, author: v.author, totalChapters: v.totalChapters ? Number(v.totalChapters) : null }, { onSuccess: () => reset() }))}
          >
            <h2 className="text-lg font-semibold">Trocar livro do mês</h2>
            <Field label="Título" htmlFor="title" error={errors.title?.message}><Input id="title" {...register("title")} /></Field>
            <Field label="Autor" htmlFor="author" error={errors.author?.message}><Input id="author" {...register("author")} /></Field>
            <Field label="Total de capítulos" htmlFor="chapters" error={errors.totalChapters?.message}><Input id="chapters" inputMode="numeric" {...register("totalChapters")} /></Field>
            <Button type="submit" disabled={set.isPending}>Salvar livro</Button>
          </form>
        </Card>
      ) : (
        <Card className="flex items-center gap-3 text-sm text-muted-foreground"><Lock className="h-5 w-5 shrink-0" aria-hidden /> Somente o administrador pode trocar o livro do mês.</Card>
      )}
    </>
  );
}
