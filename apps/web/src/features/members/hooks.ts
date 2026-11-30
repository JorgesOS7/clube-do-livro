import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type Role } from "@/api";

export const useMembers = () => useQuery({ queryKey: ["members"], queryFn: () => api.listMembers() });

export function useMemberActions() {
  const qc = useQueryClient();
  const opts = (msg: string) => ({
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["members"] }); toast.success(msg); },
    onError: (e: Error) => toast.error(e.message),
  });
  return {
    invite: useMutation({ mutationFn: (v: { email: string; role: Exclude<Role, "admin"> }) => api.inviteMember(v.email, v.role), ...opts("Convite enviado") }),
    resend: useMutation({ mutationFn: (email: string) => api.resendInvite(email), ...opts("Convite reenviado") }),
    cancel: useMutation({ mutationFn: (email: string) => api.cancelInvite(email), ...opts("Convite cancelado") }),
    setRole: useMutation({ mutationFn: (v: { id: string; role: Role }) => api.setMemberRole(v.id, v.role), ...opts("Perfil atualizado") }),
    remove: useMutation({ mutationFn: (id: string) => api.removeMember(id), ...opts("Membro removido") }),
  };
}
