import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Field } from "@/components/molecules/Field";
import { CenteredLayout } from "@/components/templates/CenteredLayout";
import { useAuth } from "@/features/auth/AuthProvider";
import { can } from "@/features/auth/permissions";

const schema = z.object({
  name: z.string().trim().min(2, "Informe seu nome"),
  password: z.string().min(8, "Mínimo de 8 caracteres"),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "As senhas não conferem" });
type Values = z.infer<typeof schema>;

export default function AcceptInvite() {
  const { acceptInvite } = useAuth();
  const nav = useNavigate();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  const submit = async (v: Values) => {
    try {
      const p = await acceptInvite({ name: v.name, password: v.password });
      nav(can.openPanel(p.role) ? "/painel/livro" : "/feed", { replace: true });
    } catch (e) { setError("root", { message: (e as Error).message }); }
  };

  return (
    <CenteredLayout title="Aceitar convite" subtitle="Defina seu nome e uma senha para entrar no clube.">
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4" noValidate>
        <Field label="Nome" htmlFor="name" error={errors.name?.message}><Input id="name" autoComplete="name" {...register("name")} /></Field>
        <Field label="Senha" htmlFor="password" error={errors.password?.message}><Input id="password" type="password" autoComplete="new-password" {...register("password")} /></Field>
        <Field label="Confirmar senha" htmlFor="confirm" error={errors.confirm?.message}><Input id="confirm" type="password" autoComplete="new-password" {...register("confirm")} /></Field>
        {errors.root && <p role="alert" className="text-sm text-destructive">{errors.root.message}</p>}
        <Button type="submit" block disabled={isSubmitting}>Entrar no clube</Button>
      </form>
    </CenteredLayout>
  );
}
