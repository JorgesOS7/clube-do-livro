import { Moon, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/atoms/Button";
import { Card } from "@/components/atoms/Card";
import { PageHeader } from "@/components/molecules/PageHeader";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTheme } from "@/lib/theme";

const ROLE = { admin: "Administrador", moderator: "Moderador", reader: "Leitor" } as const;

export default function Profile() {
  const { profile, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const nav = useNavigate();
  if (!profile) return null;
  return (
    <>
      <PageHeader title="Perfil" />
      <Card>
        <p className="text-lg font-semibold">{profile.name}</p>
        <p className="text-sm text-muted-foreground">{profile.email} · {ROLE[profile.role]}</p>
      </Card>
      <Card className="flex items-center justify-between">
        <span className="font-medium">Tema {theme === "dark" ? "escuro" : "claro"}</span>
        <Button variant="outline" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />} Alternar
        </Button>
      </Card>
      <Button variant="outline" block onClick={async () => { await signOut(); nav("/entrar"); }}>Sair</Button>
    </>
  );
}
