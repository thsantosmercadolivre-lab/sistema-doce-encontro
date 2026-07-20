-- ============================================================
-- DOCE ENCONTRO — BANCO COMPLETO (schema + extra num arquivo só)
-- Cole tudo isto no SQL Editor do Supabase e rode uma vez.
-- ============================================================

-- ============================================================
-- DOCE ENCONTRO — Banco completo (Supabase)
-- Rodar no SQL Editor do Supabase ANTES de conectar o Lovable.
-- Ordem: 1) schema  2) storage  3) views  4) seed
-- ============================================================

-- ---------- 1. SCHEMA ----------

create type canal_venda as enum ('balcao', 'ifood');
create type tipo_compra as enum ('ingrediente', 'embalagem', 'outro');
create type categoria_despesa as enum ('transporte', 'comida', 'taxa', 'desconto', 'outro');

-- Perfil de quem usa (as duas sócias)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  created_at timestamptz default now()
);

-- Produtos com preço de balcão e preço de iFood
create table produtos (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,          -- 'brownie', 'kit_brigadeiro', 'kit_combinado'
  nome text not null,
  preco numeric(10,2) not null,
  preco_ifood numeric(10,2),
  ativo boolean default true,
  created_at timestamptz default now()
);

-- Um registro por dia + canal (fechamento em batelada)
create table dias_venda (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  canal canal_venda not null default 'balcao',
  ajuste numeric(10,2) default 0,     -- vendas avulsas ou acerto pra bater com o caderno (pode ser negativo)
  observacao text,
  created_at timestamptz default now(),
  unique (data, canal)
);

-- Itens vendidos no dia, com preço congelado no lançamento
create table itens_venda (
  id uuid primary key default gen_random_uuid(),
  dia_id uuid not null references dias_venda(id) on delete cascade,
  produto_id uuid not null references produtos(id),
  quantidade int not null check (quantidade >= 0),
  preco_unitario numeric(10,2) not null,
  unique (dia_id, produto_id)
);

-- Gastos do dia de venda (transporte, comida, taxa, desconto)
create table despesas_dia (
  id uuid primary key default gen_random_uuid(),
  dia_id uuid not null references dias_venda(id) on delete cascade,
  categoria categoria_despesa not null,
  valor numeric(10,2) not null check (valor >= 0),
  descricao text
);

-- Compras de material, com foto da nota fiscal
create table compras (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  tipo tipo_compra not null,
  fornecedor text,
  valor numeric(10,2) not null check (valor >= 0),
  nota_url text,                      -- caminho no bucket notas-fiscais
  observacao text,
  created_at timestamptz default now()
);

-- Dias de produção
create table producoes (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  observacao text,
  created_at timestamptz default now()
);

create table itens_producao (
  id uuid primary key default gen_random_uuid(),
  producao_id uuid not null references producoes(id) on delete cascade,
  produto_id uuid not null references produtos(id),
  quantidade int not null check (quantidade >= 0),
  unique (producao_id, produto_id)
);

-- Meta do mês
create table metas (
  id uuid primary key default gen_random_uuid(),
  mes date not null unique,           -- sempre dia 01 do mês
  meta_faturamento numeric(10,2),
  meta_lucro numeric(10,2)
);

-- Configurações soltas (taxas do iFood etc.)
create table configuracoes (
  chave text primary key,
  valor text not null
);

-- ---------- RLS: qualquer usuária logada acessa tudo (single-tenant) ----------

alter table profiles enable row level security;
alter table produtos enable row level security;
alter table dias_venda enable row level security;
alter table itens_venda enable row level security;
alter table despesas_dia enable row level security;
alter table compras enable row level security;
alter table producoes enable row level security;
alter table itens_producao enable row level security;
alter table metas enable row level security;
alter table configuracoes enable row level security;

create policy "perfil proprio" on profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare t text;
begin
  foreach t in array array['produtos','dias_venda','itens_venda','despesas_dia',
                           'compras','producoes','itens_producao','metas','configuracoes']
  loop
    execute format(
      'create policy "logada acessa" on %I for all
         using (auth.uid() is not null)
         with check (auth.uid() is not null)', t);
  end loop;
end $$;

-- ---------- 2. STORAGE: bucket das notas fiscais ----------

insert into storage.buckets (id, name, public) values ('notas-fiscais', 'notas-fiscais', false);

create policy "logada le notas" on storage.objects
  for select using (bucket_id = 'notas-fiscais' and auth.uid() is not null);
create policy "logada sobe notas" on storage.objects
  for insert with check (bucket_id = 'notas-fiscais' and auth.uid() is not null);
create policy "logada apaga notas" on storage.objects
  for delete using (bucket_id = 'notas-fiscais' and auth.uid() is not null);

-- ---------- 3. VIEWS DO PAINEL ----------

-- Resumo de cada dia de venda
create view v_resumo_dia as
select
  d.id,
  d.data,
  d.canal,
  coalesce(sum(i.quantidade * i.preco_unitario), 0) + d.ajuste            as faturamento,
  coalesce((select sum(x.valor) from despesas_dia x where x.dia_id = d.id), 0) as gastos_dia,
  coalesce(sum(i.quantidade * i.preco_unitario), 0) + d.ajuste
    - coalesce((select sum(x.valor) from despesas_dia x where x.dia_id = d.id), 0) as sobra
from dias_venda d
left join itens_venda i on i.dia_id = d.id
group by d.id;

-- Resumo por mês e canal
create view v_resumo_mes as
select
  date_trunc('month', data)::date as mes,
  canal,
  sum(faturamento) as faturamento,
  sum(gastos_dia)  as gastos_dia,
  sum(sobra)       as sobra_operacional,
  count(*)         as dias_de_venda
from v_resumo_dia
group by 1, 2;

-- Compras por mês e tipo
create view v_compras_mes as
select date_trunc('month', data)::date as mes, tipo, sum(valor) as total
from compras group by 1, 2;

-- Estoque: produzido − vendido, por produto
create view v_estoque as
select
  p.id as produto_id,
  p.nome,
  coalesce((select sum(ip.quantidade) from itens_producao ip where ip.produto_id = p.id), 0) as produzido,
  coalesce((select sum(iv.quantidade) from itens_venda iv where iv.produto_id = p.id), 0)    as vendido,
  coalesce((select sum(ip.quantidade) from itens_producao ip where ip.produto_id = p.id), 0)
  - coalesce((select sum(iv.quantidade) from itens_venda iv where iv.produto_id = p.id), 0)  as em_estoque
from produtos p
where p.ativo;

-- ---------- 4. SEED: dados reais de 14 a 20 de julho de 2026 ----------

insert into produtos (slug, nome, preco, preco_ifood) values
  ('brownie',        'Brownie',             12.00, 16.90),
  ('kit_brigadeiro', 'Kit de brigadeiro',   15.00, 20.90),
  ('kit_combinado',  'Kit brownie + brigadeiro', 26.00, 35.90);

insert into configuracoes (chave, valor) values
  ('ifood_comissao_pct',        '23'),
  ('ifood_taxa_pagamento_pct',  '3.2'),
  ('ingrediente_pct_estimado',  '31');

insert into metas (mes, meta_faturamento, meta_lucro) values
  ('2026-08-01', 4457.20, 2604.79);

-- Vendas. O campo ajuste faz o total bater com o caderno das meninas
-- (nem todo dia fecha exato na soma dos itens — descontos e vendas avulsas).
with novos as (
  insert into dias_venda (data, canal, ajuste) values
    ('2026-07-14', 'balcao', -18.00),   -- caderno: 156,00
    ('2026-07-15', 'balcao',  32.39),   -- caderno: 301,39
    ('2026-07-17', 'balcao',   0.00),   -- caderno: 123,00
    ('2026-07-18', 'balcao',  -7.00)    -- caderno: 230,00
  returning id, data
)
insert into itens_venda (dia_id, produto_id, quantidade, preco_unitario)
select n.id, p.id, q.qtd, p.preco
from novos n
join lateral (values
  ('2026-07-14'::date, 'brownie', 3), ('2026-07-14', 'kit_brigadeiro', 4), ('2026-07-14', 'kit_combinado', 3),
  ('2026-07-15', 'brownie', 10), ('2026-07-15', 'kit_brigadeiro', 3), ('2026-07-15', 'kit_combinado', 4),
  ('2026-07-17', 'brownie', 9),  ('2026-07-17', 'kit_brigadeiro', 1),
  ('2026-07-18', 'brownie', 11), ('2026-07-18', 'kit_brigadeiro', 7)
) as q(data, slug, qtd) on q.data = n.data
join produtos p on p.slug = q.slug;

insert into despesas_dia (dia_id, categoria, valor, descricao)
select d.id, x.cat::categoria_despesa, x.val, x.des
from dias_venda d
join lateral (values
  ('2026-07-14'::date, 'transporte', 24.43, 'Passagens'),
  ('2026-07-14', 'comida', 20.00, 'Lanche'),
  ('2026-07-14', 'taxa', 1.61, 'Maquininha'),
  ('2026-07-15', 'transporte', 5.30, 'Passagem'),
  ('2026-07-17', 'transporte', 5.30, 'Passagem pra casa'),
  ('2026-07-17', 'taxa', 0.37, 'Maquininha'),
  ('2026-07-17', 'desconto', 2.00, 'Desconto a cliente'),
  ('2026-07-18', 'transporte', 16.80, 'Passagens'),
  ('2026-07-18', 'transporte', 9.80, 'Uber')
) as x(data, cat, val, des) on x.data = d.data;

insert into compras (data, tipo, fornecedor, valor, observacao) values
  ('2026-07-16', 'ingrediente', 'Atacadão (WMS)', 96.46,
   'Açúcar, ovos, misturas de bolo, manteiga, leite condensado, creme de leite'),
  ('2026-07-18', 'ingrediente', 'Atacadão (WMS)', 137.19,
   'Misturas de bolo, creme de leite, manteiga, leite condensado — com R$ 4,80 de desconto'),
  ('2026-07-20', 'embalagem', 'Atacadão das Embalagens', 65.98,
   'Enrolado 20g Bluestar + 2 fundos rendados 7cm'),
  ('2026-07-20', 'embalagem', 'Atacadão das Embalagens', 60.78,
   '6 caixas D405-4 de 10un — 60 embalagens de 4 cavidades');

with novas as (
  insert into producoes (data) values
    ('2026-07-13'), ('2026-07-16'), ('2026-07-18')
  returning id, data
)
insert into itens_producao (producao_id, produto_id, quantidade)
select n.id, p.id, q.qtd
from novas n
join lateral (values
  ('2026-07-13'::date, 'brownie', 20), ('2026-07-13', 'kit_brigadeiro', 26), ('2026-07-13', 'kit_combinado', 7),
  ('2026-07-16', 'brownie', 20),
  ('2026-07-18', 'brownie', 19)
) as q(data, slug, qtd) on q.data = n.data
join produtos p on p.slug = q.slug;


-- ============================================================
-- DOCE ENCONTRO — Complemento (rodar DEPOIS do doce-encontro-schema.sql)
-- Adiciona: custo por produto (lucro), ingredientes (alerta de estoque)
-- e a % de reserva pra dividir a sobra entre os sócios.
-- ============================================================

-- ---------- 1. CUSTO POR PRODUTO (pra saber o lucro) ----------
alter table produtos add column if not exists custo_ingrediente numeric(10,2) default 0;
alter table produtos add column if not exists custo_embalagem   numeric(10,2) default 0;

-- Estimativas iniciais (as sócias ajustam em Ajustes com o custo real)
update produtos set custo_ingrediente = 3.72, custo_embalagem = 1.00 where slug = 'brownie';
update produtos set custo_ingrediente = 4.65, custo_embalagem = 1.50 where slug = 'kit_brigadeiro';
update produtos set custo_ingrediente = 8.06, custo_embalagem = 2.00 where slug = 'kit_combinado';

-- ---------- 2. INGREDIENTES (alerta de "vai faltar") ----------
create table if not exists ingredientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  unidade text,                          -- caixa, kg, dúzia, pacote…
  estoque_atual   numeric(10,2) default 0,
  estoque_minimo  numeric(10,2) default 0,
  consumo_semanal numeric(10,2) default 0,
  created_at timestamptz default now()
);

alter table ingredientes enable row level security;
create policy "logada acessa ingredientes" on ingredientes for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

insert into ingredientes (nome, unidade, estoque_atual, estoque_minimo, consumo_semanal) values
  ('Leite condensado', 'caixa',  3, 5, 6),
  ('Creme de leite',   'caixa',  4, 4, 4),
  ('Manteiga',         'kg',     2, 1, 1.5),
  ('Mistura de bolo',  'pacote', 8, 3, 5),
  ('Ovos',             'dúzia',  5, 2, 4);

-- ---------- 3. RESERVA PRA REINVESTIR (divisão entre sócios) ----------
insert into configuracoes (chave, valor) values ('reserva_reinvestir_pct', '20')
  on conflict (chave) do nothing;

-- Opcional: view de lucro por produto no mês (o app também calcula no cliente)
create or replace view v_lucro_produto as
select
  p.id as produto_id,
  p.nome,
  p.preco,
  (coalesce(p.custo_ingrediente,0) + coalesce(p.custo_embalagem,0)) as custo_unitario,
  date_trunc('month', d.data)::date as mes,
  sum(iv.quantidade) as vendidos,
  sum(iv.quantidade * iv.preco_unitario) as receita,
  sum(iv.quantidade) * (coalesce(p.custo_ingrediente,0) + coalesce(p.custo_embalagem,0)) as custo_total,
  sum(iv.quantidade * iv.preco_unitario)
    - sum(iv.quantidade) * (coalesce(p.custo_ingrediente,0) + coalesce(p.custo_embalagem,0)) as lucro
from itens_venda iv
join produtos p on p.id = iv.produto_id
join dias_venda d on d.id = iv.dia_id
group by p.id, p.nome, p.preco, p.custo_ingrediente, p.custo_embalagem, date_trunc('month', d.data);
