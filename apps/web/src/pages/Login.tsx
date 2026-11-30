import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { api } from "@/api";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Field } from "@/components/molecules/Field";
import { CenteredLayout } from "@/components/templates/CenteredLayout";
import { useAuth } from "@/features/auth/AuthProvider";
import { can } from "@/features/auth/permissions";

const schema = z.object({ email: z.string().email("E-mail inválido"), password: z.string().min(1, "Informe a senha") });
type Values = z.infer<typeof schema>;

const DEMO = [
  { email: "admin@clube.demo", label: "Entrar como Administrador" },
  { email: "moderador@clube.demo", label: "Entrar como Moderador" },
  { email: "ana@clube.demo", label: "Entrar como Leitor" },
];

export default function Login() {
  const { profile, signIn } = useAuth();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  const go = (role: Parameters<typeof can.openPanel>[0]) => nav(from ?? (can.openPanel(role) ? "/painel/livro" : "/feed"), { replace: true });
  if (profile) return <Navigate to={can.openPanel(profile.role) ? "/painel/livro" : "/feed"} replace />;

  const submit = async (v: Values) => {
    try { go((await signIn(v.email, v.password)).role); }
    catch (e) { setError("root", { message: (e as Error).message }); }
  };

  return (
    <CenteredLayout title="Entrar" subtitle="O cadastro é feito apenas por convite do administrador.">
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4" noValidate>
        <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" {...register("email")} />
        </Field>
        <Field label="Senha" htmlFor="password" error={errors.password?.message}>
          <Input id="password" type="password" autoComplete="current-password" {...register("password")} />
        </Field>
        {errors.root && <p role="alert" className="text-sm text-destructive">{errors.root.message}</p>}
        <Button type="submit" block disabled={isSubmitting}>Entrar</Button>
      </form>
      {api.mode === "demo" && (
        <div className="flex flex-col gap-2 rounded-card border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Modo demonstração (sem Supabase configurado). Escolha um perfil:</p>
          {DEMO.map((d) => (
            <Button key={d.email} variant="outline" block onClick={async () => go((await signIn(d.email, "demo")).role)}>{d.label}</Button>
          ))}
        </div>
      )}
    </CenteredLayout>
  );
}
