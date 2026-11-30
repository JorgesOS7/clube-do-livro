-- Dados de exemplo (livro do mês e evento). O primeiro admin é criado no painel do Supabase (Auth > Users).
insert into public.books (title, author, total_chapters, month)
values ('Dom Casmurro', 'Machado de Assis', 148, date_trunc('month', now())::date)
on conflict (month) do nothing;
