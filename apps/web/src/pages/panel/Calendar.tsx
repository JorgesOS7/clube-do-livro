import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/atoms/Button";
import { Input, Textarea } from "@/components/atoms/Input";
import { Spinner } from "@/components/atoms/Spinner";
import { Field } from "@/components/molecules/Field";
import { Modal } from "@/components/molecules/Modal";
import { PageHeader } from "@/components/molecules/PageHeader";
import { EventList } from "@/components/organisms/EventList";
import { useCreateEvent, useEvents } from "@/features/events/hooks";

const schema = z.object({
  kind: z.enum(["meeting", "social"]),
  title: z.string().trim().min(1, "Informe o título"),
  startsAt: z.string().min(1, "Informe data e hora"),
  location: z.string().trim(),
  description: z.string().trim(),
});
type Values = z.infer<typeof schema>;

export default function Calendar() {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useEvents();
  const create = useCreateEvent(() => { setOpen(false); reset(); });
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { kind: "meeting" } });

  return (
    <>
      <PageHeader title="Calendário" action={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4" aria-hidden /> Novo evento</Button>} />
      {isLoading ? <Spinner /> : <EventList events={data ?? []} />}
      <Modal open={open} onOpenChange={setOpen} title="Novo evento">
        <form className="flex flex-col gap-3" noValidate onSubmit={handleSubmit((v) => create.mutate({ ...v, startsAt: new Date(v.startsAt).toISOString() }))}>
          <Field label="Tipo" htmlFor="kind">
            <select id="kind" className="min-h-btn rounded-btn border border-border bg-card px-3 text-sm" {...register("kind")}>
              <option value="meeting">Reunião</option>
              <option value="social">Confraternização</option>
            </select>
          </Field>
          <Field label="Título" htmlFor="ev-title" error={errors.title?.message}><Input id="ev-title" {...register("title")} /></Field>
          <Field label="Data e hora" htmlFor="startsAt" error={errors.startsAt?.message}><Input id="startsAt" type="datetime-local" {...register("startsAt")} /></Field>
          <Field label="Local" htmlFor="location"><Input id="location" {...register("location")} /></Field>
          <Field label="Descrição" htmlFor="description"><Textarea id="description" {...register("description")} /></Field>
          <Button type="submit" disabled={create.isPending}>Criar evento</Button>
        </form>
      </Modal>
    </>
  );
}
