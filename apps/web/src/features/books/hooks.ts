import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/api";

export const useCurrentBook = () => useQuery({ queryKey: ["book"], queryFn: () => api.getCurrentBook() });

export function useSetBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.setCurrentBook,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["book"] }); toast.success("Livro do mês atualizado"); },
    onError: (e: Error) => toast.error(e.message),
  });
}
