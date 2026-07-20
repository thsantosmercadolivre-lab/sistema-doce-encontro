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
