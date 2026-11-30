import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/atoms/Button";
import { Input, Textarea } from "@/components/atoms/Input";
import { Field } from "@/components/molecules/Field";
import { PageHeader } from "@/components/molecules/PageHeader";
import { useCreatePost } from "@/features/posts/hooks";

const schema = z.object({ title: z.string().trim().min(1, "Informe o título"), body: z.string().trim().min(1, "Escreva o conteúdo") });
type Values = z.infer<typeof schema>;

export default function NewPost() {
  const nav = useNavigate();
  const create = useCreatePost(() => nav("/painel/posts"));
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  return (
    <>
      <PageHeader title="Novo post" />
      <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit((v) => create.mutate(v))}>
        <Field label="Título" htmlFor="title" error={errors.title?.message}><Input id="title" {...register("title")} /></Field>
        <Field label="Conteúdo" htmlFor="body" error={errors.body?.message}><Textarea id="body" className="min-h-48" {...register("body")} /></Field>
        <Button type="submit" disabled={create.isPending}>Publicar</Button>
      </form>
    </>
  );
}
