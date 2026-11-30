import { MapPin } from "lucide-react";
import type { ClubEvent } from "@/api";
import { Badge } from "@/components/atoms/Badge";
import { Card } from "@/components/atoms/Card";
import { EmptyState } from "@/components/molecules/EmptyState";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function EventList({ events }: { events: ClubEvent[] }) {
  if (!events.length) return <EmptyState text="Nenhum evento agendado." />;
  return (
    <ul className="flex flex-col gap-3">
      {events.map((e) => (
        <li key={e.id}>
          <Card className={cn("border-l-4", e.kind === "meeting" ? "border-l-olive" : "border-l-primary")}>
            <Badge tone={e.kind === "meeting" ? "olive" : "terracotta"}>{e.kind === "meeting" ? "Reunião" : "Confraternização"}</Badge>
            <h3 className="mt-2 text-lg font-semibold">{e.title}</h3>
            <p className="text-sm text-muted-foreground">{fmtDateTime(e.startsAt)}</p>
            {e.location && <p className="mt-1 flex items-center gap-1 text-sm"><MapPin className="h-4 w-4" aria-hidden />{e.location}</p>}
            {e.description && <p className="mt-2 text-sm">{e.description}</p>}
          </Card>
        </li>
      ))}
    </ul>
  );
}
