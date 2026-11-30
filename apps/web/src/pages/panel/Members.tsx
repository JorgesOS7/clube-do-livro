import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Member, Role } from "@/api";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Card } from "@/components/atoms/Card";
import { Input } from "@/components/atoms/Input";
import { Spinner } from "@/components/atoms/Spinner";
import { Field } from "@/components/molecules/Field";
import { Modal } from "@/components/molecules/Modal";
import { PageHeader } from "@/components/molecules/PageHeader";
import { useAuth } from "@/features/auth/AuthProvider";
import { useMemberActions, useMembers } from "@/features/members/hooks";

const ROLE: Record<Role, string> = { admin: "Administrador", moderator: "Moderador", reader: "Leitor" };
const schema = z.object({ email: z.string().email("E-mail inválido"), role: z.enum(["reader", "moderator"]) });
type Values = z.infer<typeof schema>;

export default function Members() {
  const { profile } = useAuth();
  const { data, isLoading } = useMembers();
  const act = useMemberActions();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { role: "reader" } });

  const row = (m: Member) => {
    const self = m.id === profile?.id;
    return (
      <li key={m.id}>
        <Card className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold">{m.status === "pending" ? m.email : m.name}{self && " (você)"}</p>
              {m.status === "active" && <p className="text-sm text-muted-foreground">{m.email}</p>}
            </div>
            <Badge tone={m.status === "pending" ? "terracotta" : "olive"}>{m.status === "pending" ? "Convite pendente" : ROLE[m.role]}</Badge>
          </div>
          {m.status === "pending" ? (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => act.resend.mutate(m.email)}>Reenviar</Button>
              <Button size="sm" variant="ghost" onClick={() => act.cancel.mutate(m.email)}>Cancelar convite</Button>
            </div>
          ) : !self && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor={`role-${m.id}`}>Perfil de {m.name}</label>
              <select id={`role-${m.id}`} value={m.role} onChange={(e) => act.setRole.mutate({ id: m.id, role: e.target.value as Role })} className="min-h-touch rounded-btn border border-border bg-card px-3 text-sm">
                {(Object.keys(ROLE) as Role[]).map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}
              </select>
              <Button size="sm" variant="ghost" onClick={() => confirm(`Remover ${m.name}?`) && act.remove.mutate(m.id)}>Remover</Button>
            </div>
          )}
        </Card>
      </li>
    );
  };

  return (
    <>
      <PageHeader title="Membros" action={<Button size="sm" onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" aria-hidden /> Convidar</Button>} />
      {isLoading ? <Spinner /> : <ul className="flex flex-col gap-3">{data?.map(row)}</ul>}
      <Modal open={open} onOpenChange={setOpen} title="Convidar pessoa" description="A pessoa recebe um link pessoal com validade para definir nome e senha.">
        <form className="flex flex-col gap-3" noValidate onSubmit={handleSubmit((v) => act.invite.mutate(v, { onSuccess: () => { setOpen(false); reset(); } }))}>
          <Field label="E-mail" htmlFor="inv-email" error={errors.email?.message}><Input id="inv-email" type="email" {...register("email")} /></Field>
          <Field label="Perfil" htmlFor="inv-role">
            <select id="inv-role" className="min-h-btn rounded-btn border border-border bg-card px-3 text-sm" {...register("role")}>
              <option value="reader">Leitor</option>
              <option value="moderator">Moderador</option>
            </select>
          </Field>
          <Button type="submit" disabled={act.invite.isPending}>Enviar convite</Button>
        </form>
      </Modal>
    </>
  );
}
