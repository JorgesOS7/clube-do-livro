import { Spinner } from "@/components/atoms/Spinner";
import { PageHeader } from "@/components/molecules/PageHeader";
import { EventList } from "@/components/organisms/EventList";
import { useEvents } from "@/features/events/hooks";

export default function Events() {
  const { data, isLoading } = useEvents();
  return (<><PageHeader title="Eventos" />{isLoading ? <Spinner /> : <EventList events={data ?? []} />}</>);
}
