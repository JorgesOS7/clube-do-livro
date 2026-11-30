import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/api";

const { auth } = vi.hoisted(() => ({
  auth: { current: { profile: null as Profile | null, loading: false } },
}));
vi.mock("@/features/auth/AuthProvider", () => ({ useAuth: () => auth.current }));

import { RequireRole } from "@/features/auth/RequireRole";

const user = (role: Profile["role"]): Profile => ({ id: "1", name: "Teste", email: "t@t.com", role });

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/entrar" element={<p>tela de login</p>} />
        <Route path="/feed" element={<p>feed do leitor</p>} />
        <Route element={<RequireRole />}>
          <Route path="/perfil" element={<p>perfil</p>} />
        </Route>
        <Route element={<RequireRole staff />}>
          <Route path="/painel" element={<p>painel</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => { auth.current = { profile: null, loading: false }; });

describe("RequireRole", () => {
  it("redireciona visitante para o login", () => {
    renderAt("/perfil");
    expect(screen.getByText("tela de login")).toBeInTheDocument();
  });

  it("redireciona visitante também nas rotas do painel", () => {
    renderAt("/painel");
    expect(screen.getByText("tela de login")).toBeInTheDocument();
  });

  it("não decide nada enquanto a sessão carrega", () => {
    auth.current = { profile: null, loading: true };
    renderAt("/painel");
    expect(screen.queryByText("tela de login")).not.toBeInTheDocument();
    expect(screen.queryByText("painel")).not.toBeInTheDocument();
  });

  it("leitor logado acessa rotas comuns", () => {
    auth.current = { profile: user("reader"), loading: false };
    renderAt("/perfil");
    expect(screen.getByText("perfil")).toBeInTheDocument();
  });

  it("leitor é barrado no painel", () => {
    auth.current = { profile: user("reader"), loading: false };
    renderAt("/painel");
    expect(screen.getByText("feed do leitor")).toBeInTheDocument();
  });

  it.each(["moderator", "admin"] as const)("%s entra no painel", (role) => {
    auth.current = { profile: user(role), loading: false };
    renderAt("/painel");
    expect(screen.getByText("painel")).toBeInTheDocument();
  });
});
