import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { BookOpen, CalendarDays, FileText, Home, LayoutDashboard, User, Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { can } from "@/features/auth/permissions";
import { cn } from "@/lib/utils";
import { api } from "@/api";

const readerNav = [
  { to: "/feed", label: "Feed", icon: Home },
  { to: "/eventos", label: "Eventos", icon: CalendarDays },
  { to: "/perfil", label: "Perfil", icon: User },
];
const panelNav = (admin: boolean) => [
  { to: "/painel/livro", label: "Livro", icon: BookOpen },
  { to: "/painel/calendario", label: "Agenda", icon: CalendarDays },
  { to: "/painel/posts", label: "Posts", icon: FileText },
  ...(admin ? [{ to: "/painel/membros", label: "Membros", icon: Users }] : []),
];

export function AppShell({ area }: { area: "blog" | "panel" }) {
  const { profile } = useAuth();
  const { pathname } = useLocation();
  if (!profile) return null;
  const isStaff = can.openPanel(profile.role);
  const nav = area === "panel" ? panelNav(can.manageMembers(profile.role)) : readerNav;

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur">
        <Link to={area === "panel" ? "/painel/livro" : "/feed"} className="font-serif text-lg font-semibold">
          Clube do Livro
        </Link>
        <div className="flex items-center gap-2">
          {api.mode === "demo" && <span className="rounded-pill bg-olive-soft px-2 py-1 text-xs font-semibold text-olive-soft-foreground">demo</span>}
          {isStaff && (
            <Link
              to={area === "panel" ? "/feed" : "/painel/livro"}
              className="inline-flex min-h-touch items-center gap-1.5 rounded-btn px-3 text-sm font-medium text-primary hover:bg-primary-soft"
            >
              {area === "panel" ? <><Home className="h-4 w-4" aria-hidden /> Ir ao Blog</> : <><LayoutDashboard className="h-4 w-4" aria-hidden /> Painel</>}
            </Link>
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-5 p-4 pb-28" key={pathname}>
        <Outlet />
      </main>
      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card">
        <ul className="mx-auto flex max-w-2xl justify-around">
          {nav.map(({ to, label, icon: Icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn("flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-xs font-medium", isActive ? "text-primary" : "text-muted-foreground")
                }
              >
                <Icon className="h-5 w-5" aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
