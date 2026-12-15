-- Execute este script inteiro no Supabase: painel do projeto > SQL Editor > New query > Run.

-- ========== TABELA DE REGISTROS (contatos/visitas) ==========
create table if not exists public.registros (
  id uuid primary key default gen_random_uuid(),
  dia int,
  mes int not null,
  ano int not null,
  funcao text not null,        -- 'Sen' | 'Dep' | 'Consultor' | 'AsPar EB' | 'OM'
  nome text not null,
  partido text,                 -- sigla do partido, órgão/consultoria (consultores) ou nome da OM (OM)
  uf text,                      -- UF do parlamentar, ou estado do assessor (AsPar EB)
  papel text,                   -- 'S' Senador | 'AS' Asse.Sen | 'D' Deputado | 'AD' Asse.Dep | 'C' Consultor | 'AE' AsPar EB | 'OM' Organização Militar
  espectro text,                -- 'E' Esquerda | 'D' Direita | 'C' Centro
  assunto text,                 -- AsPar EB e OM: 'Cartilha' | 'Dúvida' | 'Emendas Parlamentares' (antes 'Ajuste de emenda') | 'Execução orçamentária' | 'Pedidos de parlamentar' | 'SIOPLEEx' | 'Outros'
  autor text not null,          -- quem lançou o registro
  protocolo text,
  criado_em timestamptz not null default now()
);

alter table public.registros enable row level security;

create policy "registros_select_autenticados"
  on public.registros for select to authenticated using (true);
create policy "registros_insert_autenticados"
  on public.registros for insert to authenticated with check (true);
create policy "registros_delete_autenticados"
  on public.registros for delete to authenticated using (true);
-- Edição dos lançamentos (aba Histórico).
drop policy if exists "registros_update_autenticados" on public.registros;
create policy "registros_update_autenticados"
  on public.registros for update to authenticated using (true) with check (true);

-- ========== TABELA DE PARTIDOS (editável pelo app) ==========
create table if not exists public.partidos (
  id uuid primary key default gen_random_uuid(),
  sigla text not null,
  nome text not null,
  espectro text not null,       -- 'E' | 'D' | 'C'
  criado_em timestamptz not null default now()
);

alter table public.partidos enable row level security;

create policy "partidos_select_autenticados"
  on public.partidos for select to authenticated using (true);
create policy "partidos_insert_autenticados"
  on public.partidos for insert to authenticated with check (true);
create policy "partidos_update_autenticados"
  on public.partidos for update to authenticated using (true) with check (true);
create policy "partidos_delete_autenticados"
  on public.partidos for delete to authenticated using (true);

-- ========== TABELA DE USUÁRIOS (nome exibido + e-mail de login) ==========
-- Vincula o e-mail que faz login a um nome amigável, usado para preencher
-- automaticamente o campo "Registrado por" nos lançamentos.
-- A CRIAÇÃO DO LOGIN em si continua sendo feita no painel do Supabase
-- (Authentication > Users); aqui só guardamos a associação nome <-> e-mail.
create table if not exists public.usuarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text,                   -- e-mail de login associado (pode ficar vazio até você preencher)
  criado_em timestamptz not null default now()
);

alter table public.usuarios enable row level security;

create policy "usuarios_select_autenticados"
  on public.usuarios for select to authenticated using (true);
create policy "usuarios_insert_autenticados"
  on public.usuarios for insert to authenticated with check (true);
create policy "usuarios_update_autenticados"
  on public.usuarios for update to authenticated using (true) with check (true);
create policy "usuarios_delete_autenticados"
  on public.usuarios for delete to authenticated using (true);

-- ========== TEMPO REAL (todos veem os lançamentos na hora) ==========
alter publication supabase_realtime add table public.registros;
alter publication supabase_realtime add table public.partidos;
alter publication supabase_realtime add table public.usuarios;

-- Observações:
-- - A lista inicial de partidos (vinda da planilha) é inserida automaticamente
--   pelo app no primeiro acesso, caso a tabela esteja vazia.
-- - A lista inicial de usuários (Maj Tiago Felix, Maj Torres, ST Bacchiega) também
--   é semeada pelo app no primeiro acesso; você depois associa o e-mail de cada um
--   na aba Configurações > Usuários.
