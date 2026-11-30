import { createContext, useContext, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Profile } from "@/api";

interface AuthCtx {
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<Profile>;
  acceptInvite: (i: { name: string; password: string }) => Promise<Profile>;
  signOut: () => Promise<void>;
}
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["profile"], queryFn: () => api.getProfile(), staleTime: Infinity });
  const set = (p: Profile | null) => {
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "profile" }); // dados da sessão anterior
    qc.setQueryData(["profile"], p);
  };

  const value: AuthCtx = {
    profile: data ?? null,
    loading: isLoading,
    signIn: async (e, p) => { const u = await api.signIn(e, p); set(u); return u; },
    acceptInvite: async (i) => { const u = await api.acceptInvite(i); set(u); return u; },
    signOut: async () => { await api.signOut(); set(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth fora do AuthProvider");
  return c;
}
