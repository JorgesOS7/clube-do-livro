import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { Spinner } from "@/components/atoms/Spinner";
import { AppShell } from "@/components/templates/AppShell";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { RequireRole } from "@/features/auth/RequireRole";
import { useTheme } from "@/lib/theme";

const Login = lazy(() => import("@/pages/Login"));
const AcceptInvite = lazy(() => import("@/pages/AcceptInvite"));
const Feed = lazy(() => import("@/pages/reader/Feed"));
const PostPage = lazy(() => import("@/pages/reader/PostPage"));
const Events = lazy(() => import("@/pages/reader/Events"));
const Profile = lazy(() => import("@/pages/reader/Profile"));
const Book = lazy(() => import("@/pages/panel/Book"));
const Calendar = lazy(() => import("@/pages/panel/Calendar"));
const Posts = lazy(() => import("@/pages/panel/Posts"));
const NewPost = lazy(() => import("@/pages/panel/NewPost"));
const Members = lazy(() => import("@/pages/panel/Members"));

const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });

export default function App() {
  const { theme } = useTheme();
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/entrar" element={<Login />} />
              <Route path="/convite" element={<AcceptInvite />} />
              <Route element={<RequireRole />}>
                <Route element={<AppShell area="blog" />}>
                  <Route path="/feed" element={<Feed />} />
                  <Route path="/posts/:id" element={<PostPage />} />
                  <Route path="/eventos" element={<Events />} />
                  <Route path="/perfil" element={<Profile />} />
                </Route>
              </Route>
              <Route element={<RequireRole staff />}>
                <Route element={<AppShell area="panel" />}>
                  <Route path="/painel/livro" element={<Book />} />
                  <Route path="/painel/calendario" element={<Calendar />} />
                  <Route path="/painel/posts" element={<Posts />} />
                  <Route path="/painel/posts/novo" element={<NewPost />} />
                  <Route path="/painel/membros" element={<AdminOnlyMembers />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/feed" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
      <Toaster theme={theme} position="top-center" />
    </QueryClientProvider>
  );
}

import { useAuth } from "@/features/auth/AuthProvider";
import { can } from "@/features/auth/permissions";
function AdminOnlyMembers() {
  const { profile } = useAuth();
  if (!profile || !can.manageMembers(profile.role)) return <Navigate to="/painel/livro" replace />;
  return <Members />;
}
