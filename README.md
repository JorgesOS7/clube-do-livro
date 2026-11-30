# Clube do Livro

Monorepo pnpm. Frontend em `apps/web`.

    pnpm install
    pnpm dev      # modo demonstração (sem chaves) ou Supabase se VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY existirem
    pnpm test
    pnpm build

Backend: `supabase/migrations`, `seed.sql` e a Edge Function `manage-members`.
O primeiro admin e criado manualmente em Auth > Users (o trigger o promove a admin).
