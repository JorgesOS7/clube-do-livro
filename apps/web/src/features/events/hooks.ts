import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/api";

export const useEvents = () => useQuery({ queryKey: ["events"], queryFn: () => api.listEvents() });

export function useCreateEvent(onDone?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createEvent,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["events"] }); toast.success("Evento criado"); onDone?.(); },
    onError: (e: Error) => toast.error(e.message),
  });
}
