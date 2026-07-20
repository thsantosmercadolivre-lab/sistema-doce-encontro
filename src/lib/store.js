// ============================================================
// Doce Encontro — camada de dados
// Espelha o schema do Supabase (doce-encontro-schema.sql) em memória,
// com persistência em localStorage. Serve para dar vida e testar o app
// aqui no chat antes de subir pro Lovable (onde os mesmos dados vêm do
// Supabase, via o schema já pronto).
// ============================================================

const STORAGE_KEY = 'doce_encontro_db_v3'

// Senha compartilhada das 3 sócias na prévia. No Lovable, a senha real é
// definida ao criar cada conta no Supabase (troque por uma senha de verdade).
export const SENHA_PADRAO = 'doce2026'

// IDs fixos dos produtos (equivalem aos uuid do seed)
const P = { brownie: 'p_brownie', kit_brigadeiro: 'p_kit_brig', kit_combinado: 'p_kit_comb' }

let uid = 1000
const newId = () => `id_${uid++}`

// ---------- SEED: dados reais de 13 a 20 de julho de 2026 ----------
function seed() {
  // custo_ingrediente e custo_embalagem = custo POR UNIDADE (estimativas iniciais; elas ajustam em Ajustes)
  const produtos = [
    { id: P.brownie, slug: 'brownie', nome: 'Brownie', preco: 12.0, preco_ifood: 16.9, custo_ingrediente: 3.72, custo_embalagem: 1.0, ativo: true },
    { id: P.kit_brigadeiro, slug: 'kit_brigadeiro', nome: 'Kit de brigadeiro', preco: 15.0, preco_ifood: 20.9, custo_ingrediente: 4.65, custo_embalagem: 1.5, ativo: true },
    { id: P.kit_combinado, slug: 'kit_combinado', nome: 'Kit brownie + brigadeiro', preco: 26.0, preco_ifood: 35.9, custo_ingrediente: 8.06, custo_embalagem: 2.0, ativo: true },
  ]

  const configuracoes = {
    ifood_comissao_pct: '23',
    ifood_taxa_pagamento_pct: '3.2',
    ingrediente_pct_estimado: '31',
    reserva_reinvestir_pct: '20', // quanto da sobra fica pra reinvestir antes de dividir
  }

  // Ingredientes com estoque atual, mínimo e consumo médio por semana (pro alerta "vai faltar")
  const ingredientes = [
    { id: newId(), nome: 'Leite condensado', unidade: 'caixa', estoque_atual: 3, estoque_minimo: 5, consumo_semanal: 6 },
    { id: newId(), nome: 'Creme de leite', unidade: 'caixa', estoque_atual: 4, estoque_minimo: 4, consumo_semanal: 4 },
    { id: newId(), nome: 'Manteiga', unidade: 'kg', estoque_atual: 2, estoque_minimo: 1, consumo_semanal: 1.5 },
    { id: newId(), nome: 'Mistura de bolo', unidade: 'pacote', estoque_atual: 8, estoque_minimo: 3, consumo_semanal: 5 },
    { id: newId(), nome: 'Ovos', unidade: 'dúzia', estoque_atual: 5, estoque_minimo: 2, consumo_semanal: 4 },
  ]

  const metas = [{ id: newId(), mes: '2026-08-01', meta_faturamento: 4457.2, meta_lucro: 2604.79 }]

  // Dias de venda (todos balcão em julho) + ajuste pra bater com o caderno
  const diasSpec = [
    { data: '2026-07-14', canal: 'balcao', ajuste: -18.0, itens: { brownie: 3, kit_brigadeiro: 4, kit_combinado: 3 },
      despesas: [['transporte', 24.43, 'Passagens'], ['comida', 20.0, 'Lanche'], ['taxa', 1.61, 'Maquininha']] },
    { data: '2026-07-15', canal: 'balcao', ajuste: 32.39, itens: { brownie: 10, kit_brigadeiro: 3, kit_combinado: 4 },
      despesas: [['transporte', 5.3, 'Passagem']] },
    { data: '2026-07-17', canal: 'balcao', ajuste: 0.0, itens: { brownie: 9, kit_brigadeiro: 1 },
      despesas: [['transporte', 5.3, 'Passagem pra casa'], ['taxa', 0.37, 'Maquininha'], ['desconto', 2.0, 'Desconto a cliente']] },
    { data: '2026-07-18', canal: 'balcao', ajuste: -7.0, itens: { brownie: 11, kit_brigadeiro: 7 },
      despesas: [['transporte', 16.8, 'Passagens'], ['transporte', 9.8, 'Uber']] },
  ]

  const dias_venda = []
  const itens_venda = []
  const despesas_dia = []
  for (const d of diasSpec) {
    const dia_id = newId()
    dias_venda.push({ id: dia_id, data: d.data, canal: d.canal, ajuste: d.ajuste, observacao: null })
    for (const [slug, qtd] of Object.entries(d.itens)) {
      const prod = produtos.find((p) => p.slug === slug)
      itens_venda.push({ id: newId(), dia_id, produto_id: prod.id, quantidade: qtd, preco_unitario: prod.preco })
    }
    for (const [cat, valor, desc] of d.despesas) {
      despesas_dia.push({ id: newId(), dia_id, categoria: cat, valor, descricao: desc })
    }
  }

  const compras = [
    { id: newId(), data: '2026-07-16', tipo: 'ingrediente', fornecedor: 'Atacadão (WMS)', valor: 96.46, nota_url: null,
      observacao: 'Açúcar, ovos, misturas de bolo, manteiga, leite condensado, creme de leite' },
    { id: newId(), data: '2026-07-18', tipo: 'ingrediente', fornecedor: 'Atacadão (WMS)', valor: 137.19, nota_url: null,
      observacao: 'Misturas de bolo, creme de leite, manteiga, leite condensado — com R$ 4,80 de desconto' },
    { id: newId(), data: '2026-07-20', tipo: 'embalagem', fornecedor: 'Atacadão das Embalagens', valor: 65.98, nota_url: null,
      observacao: 'Enrolado 20g Bluestar + 2 fundos rendados 7cm' },
    { id: newId(), data: '2026-07-20', tipo: 'embalagem', fornecedor: 'Atacadão das Embalagens', valor: 60.78, nota_url: null,
      observacao: '6 caixas D405-4 de 10un — 60 embalagens de 4 cavidades' },
  ]

  const producoesSpec = [
    { data: '2026-07-13', itens: { brownie: 20, kit_brigadeiro: 26, kit_combinado: 7 } },
    { data: '2026-07-16', itens: { brownie: 20 } },
    { data: '2026-07-18', itens: { brownie: 19 } },
  ]
  const producoes = []
  const itens_producao = []
  for (const pr of producoesSpec) {
    const producao_id = newId()
    producoes.push({ id: producao_id, data: pr.data, observacao: null })
    for (const [slug, qtd] of Object.entries(pr.itens)) {
      const prod = produtos.find((p) => p.slug === slug)
      itens_producao.push({ id: newId(), producao_id, produto_id: prod.id, quantidade: qtd })
    }
  }

  // Contas de acesso. Na prévia local isto simula o Supabase Auth + profiles.
  // No Lovable: criar os 3 usuários em Authentication → Users com a MESMA senha
  // e inserir os nomes na tabela profiles.
  const usuarios = [
    { email: 'duda@doceencontro.com', senha: SENHA_PADRAO, nome: 'Duda' },
    { email: 'isabella@doceencontro.com', senha: SENHA_PADRAO, nome: 'Isabella' },
    { email: 'thiago@doceencontro.com', senha: SENHA_PADRAO, nome: 'Thiago' },
  ]

  return {
    profile: { nome: 'Duda' },
    usuarios,
    produtos,
    ingredientes,
    dias_venda,
    itens_venda,
    despesas_dia,
    compras,
    producoes,
    itens_producao,
    metas,
    configuracoes,
  }
}

// ---------- Store observável simples ----------
let db = load()
const listeners = new Set()

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      // mantém uid acima de qualquer id existente
      return parsed
    }
  } catch (e) {
    console.warn('Falha ao ler dados salvos, recomeçando', e)
  }
  const fresh = seed()
  persist(fresh)
  return fresh
}

function persist(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch (e) {
    console.warn('Falha ao salvar', e)
  }
}

function commit(next) {
  db = next
  persist(db)
  listeners.forEach((l) => l())
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getDb() {
  return db
}

export function resetDb() {
  localStorage.removeItem(STORAGE_KEY)
  uid = 1000
  commit(seed())
}

// ---------- Helpers de mês ----------
export const monthKey = (dataStr) => dataStr.slice(0, 7) // 'YYYY-MM'
export const monthStart = (ym) => `${ym}-01`

// ---------- VIEWS (equivalem às views do Supabase) ----------

// v_resumo_dia
export function resumoDia(dia) {
  const itens = db.itens_venda.filter((i) => i.dia_id === dia.id)
  const bruto = itens.reduce((s, i) => s + i.quantidade * i.preco_unitario, 0)
  const faturamento = bruto + (dia.ajuste || 0)
  const gastos_dia = db.despesas_dia.filter((x) => x.dia_id === dia.id).reduce((s, x) => s + x.valor, 0)
  return { id: dia.id, data: dia.data, canal: dia.canal, bruto, faturamento, gastos_dia, sobra: faturamento - gastos_dia }
}

// resumo do mês inteiro (todos os canais)
export function resumoMes(ym) {
  const dias = db.dias_venda.filter((d) => monthKey(d.data) === ym)
  const resumos = dias.map(resumoDia)
  const entrou = resumos.reduce((s, r) => s + r.faturamento, 0)
  const gastosDia = resumos.reduce((s, r) => s + r.gastos_dia, 0)
  const comprasMes = db.compras.filter((c) => monthKey(c.data) === ym).reduce((s, c) => s + c.valor, 0)
  const saiu = gastosDia + comprasMes
  return {
    ym,
    entrou,
    gastosDia,
    comprasMes,
    saiu,
    sobrou: entrou - saiu,
    diasDeVenda: dias.length,
    mediaPorDia: dias.length ? entrou / dias.length : 0,
    resumos: resumos.sort((a, b) => a.data.localeCompare(b.data)),
  }
}

// v_compras_mes por tipo
export function comprasMesPorTipo(ym) {
  const out = { ingrediente: 0, embalagem: 0, outro: 0 }
  for (const c of db.compras.filter((c) => monthKey(c.data) === ym)) out[c.tipo] += c.valor
  return out
}

// v_estoque
export function estoque() {
  return db.produtos
    .filter((p) => p.ativo)
    .map((p) => {
      const produzido = db.itens_producao.filter((i) => i.produto_id === p.id).reduce((s, i) => s + i.quantidade, 0)
      const vendido = db.itens_venda.filter((i) => i.produto_id === p.id).reduce((s, i) => s + i.quantidade, 0)
      return { produto_id: p.id, nome: p.nome, produzido, vendido, em_estoque: produzido - vendido }
    })
}

// Produção do mês: total por produto + total geral + nº de dias de produção
export function producaoMes(ym) {
  const producoesDoMes = db.producoes.filter((p) => monthKey(p.data) === ym)
  const idsDoMes = new Set(producoesDoMes.map((p) => p.id))
  const porProduto = db.produtos.map((p) => {
    const total = db.itens_producao
      .filter((i) => idsDoMes.has(i.producao_id) && i.produto_id === p.id)
      .reduce((s, i) => s + i.quantidade, 0)
    return { produto_id: p.id, nome: p.nome, ativo: p.ativo, total }
  })
  const totalGeral = porProduto.reduce((s, x) => s + x.total, 0)
  return { porProduto, totalGeral, diasDeProducao: producoesDoMes.length }
}

export function producoesDoMes(ym) {
  return db.producoes.filter((p) => monthKey(p.data) === ym).sort((a, b) => b.data.localeCompare(a.data))
}

export function despesasMesPorCategoria(ym) {
  const out = { transporte: 0, comida: 0, taxa: 0, desconto: 0, outro: 0 }
  const diasIds = new Set(db.dias_venda.filter((d) => monthKey(d.data) === ym).map((d) => d.id))
  for (const x of db.despesas_dia.filter((x) => diasIds.has(x.dia_id))) out[x.categoria] += x.valor
  return out
}

export function meta(ym) {
  return db.metas.find((m) => monthKey(m.mes) === ym) || null
}

// ---------- LUCRO POR PRODUTO ----------
export function custoProduto(p) {
  return (Number(p.custo_ingrediente) || 0) + (Number(p.custo_embalagem) || 0)
}

// Lucro por produto no mês: usa a receita dos itens (sem o ajuste do dia, que é do dia
// e não dá pra atribuir a um produto) e o custo ATUAL do produto.
export function lucroPorProdutoMes(ym) {
  const diasIds = new Set(db.dias_venda.filter((d) => monthKey(d.data) === ym).map((d) => d.id))
  const linhas = db.produtos.map((p) => {
    const itens = db.itens_venda.filter((i) => i.produto_id === p.id && diasIds.has(i.dia_id))
    const vendidos = itens.reduce((s, i) => s + i.quantidade, 0)
    const receita = itens.reduce((s, i) => s + i.quantidade * i.preco_unitario, 0)
    const custoUn = custoProduto(p)
    const custoTotal = custoUn * vendidos
    const lucro = receita - custoTotal
    const lucroUn = p.preco - custoUn
    const margem = p.preco > 0 ? (lucroUn / p.preco) * 100 : 0
    return { produto_id: p.id, nome: p.nome, ativo: p.ativo, preco: p.preco, custoUn, lucroUn, margem, vendidos, receita, custoTotal, lucro }
  })
  const comVenda = linhas.filter((l) => l.vendidos > 0)
  const melhor = comVenda.slice().sort((a, b) => b.lucro - a.lucro)[0] || null
  const lucroTotal = linhas.reduce((s, l) => s + l.lucro, 0)
  return { linhas: linhas.sort((a, b) => b.lucro - a.lucro), melhor, lucroTotal }
}

// ---------- DIVISÃO ENTRE OS SÓCIOS ----------
export function socios() {
  return (db.usuarios || []).map((u) => u.nome)
}

export function divisaoMes(ym) {
  const r = resumoMes(ym)
  const sobrou = r.sobrou
  const pct = parseFloat(db.configuracoes.reserva_reinvestir_pct || '0')
  const nomes = socios()
  const n = nomes.length || 1
  // Se o mês deu prejuízo, não há o que dividir
  if (sobrou <= 0) {
    return { sobrou, reservaPct: pct, reserva: 0, aDistribuir: 0, porSocio: 0, nomes, negativo: sobrou < 0 }
  }
  const reserva = sobrou * (pct / 100)
  const aDistribuir = sobrou - reserva
  return { sobrou, reservaPct: pct, reserva, aDistribuir, porSocio: aDistribuir / n, nomes, negativo: false }
}

// ---------- INGREDIENTES ----------
export function listarIngredientes() {
  return [...(db.ingredientes || [])].sort((a, b) => a.nome.localeCompare(b.nome))
}

// nivel: 'critico' (no/abaixo do mínimo) ou 'semana' (não dura a semana). Ordena crítico primeiro.
export function alertasIngredientes() {
  const out = []
  for (const ing of db.ingredientes || []) {
    if (ing.estoque_atual <= ing.estoque_minimo) out.push({ ...ing, nivel: 'critico' })
    else if (ing.consumo_semanal > 0 && ing.estoque_atual < ing.consumo_semanal) out.push({ ...ing, nivel: 'semana' })
  }
  return out.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === 'critico' ? -1 : 1))
}

// taxa total do iFood em % (comissão + pagamento)
export function taxaIfoodPct() {
  const c = parseFloat(db.configuracoes.ifood_comissao_pct || '0')
  const p = parseFloat(db.configuracoes.ifood_taxa_pagamento_pct || '0')
  return c + p
}

export function mesesComDados() {
  const set = new Set()
  db.dias_venda.forEach((d) => set.add(monthKey(d.data)))
  db.compras.forEach((c) => set.add(monthKey(c.data)))
  db.metas.forEach((m) => set.add(monthKey(m.mes)))
  set.add(new Date().toISOString().slice(0, 7))
  return [...set].sort().reverse()
}

// ---------- MUTAÇÕES ----------

export function salvarDia({ data, canal, itens, ajuste, despesas, observacao }) {
  const next = clone()
  // itens: { produto_id: quantidade }; despesas: { categoria: valor }
  let dia = next.dias_venda.find((d) => d.data === data && d.canal === canal)
  if (dia) {
    // substitui: remove itens e despesas antigos
    next.itens_venda = next.itens_venda.filter((i) => i.dia_id !== dia.id)
    next.despesas_dia = next.despesas_dia.filter((x) => x.dia_id !== dia.id)
    dia.ajuste = ajuste || 0
    dia.observacao = observacao || null
  } else {
    dia = { id: newId(), data, canal, ajuste: ajuste || 0, observacao: observacao || null }
    next.dias_venda.push(dia)
  }
  const produtos = next.produtos
  for (const [produto_id, quantidade] of Object.entries(itens)) {
    const q = Number(quantidade)
    if (!q) continue
    const prod = produtos.find((p) => p.id === produto_id)
    const preco = canal === 'ifood' ? (prod.preco_ifood ?? prod.preco) : prod.preco
    next.itens_venda.push({ id: newId(), dia_id: dia.id, produto_id, quantidade: q, preco_unitario: preco })
  }
  for (const [categoria, valor] of Object.entries(despesas || {})) {
    const v = Number(valor)
    if (!v) continue
    next.despesas_dia.push({ id: newId(), dia_id: dia.id, categoria, valor: v, descricao: null })
  }
  commit(next)
  return dia.id
}

export function diaExistente(data, canal) {
  return db.dias_venda.find((d) => d.data === data && d.canal === canal) || null
}

export function detalheDia(dia_id) {
  const dia = db.dias_venda.find((d) => d.id === dia_id)
  if (!dia) return null
  const itens = {}
  db.itens_venda.filter((i) => i.dia_id === dia_id).forEach((i) => (itens[i.produto_id] = i.quantidade))
  const despesas = {}
  db.despesas_dia.filter((x) => x.dia_id === dia_id).forEach((x) => (despesas[x.categoria] = (despesas[x.categoria] || 0) + x.valor))
  return { ...dia, itens, despesas }
}

export function apagarDia(dia_id) {
  const next = clone()
  next.dias_venda = next.dias_venda.filter((d) => d.id !== dia_id)
  next.itens_venda = next.itens_venda.filter((i) => i.dia_id !== dia_id)
  next.despesas_dia = next.despesas_dia.filter((x) => x.dia_id !== dia_id)
  commit(next)
}

export function salvarCompra({ id, data, tipo, fornecedor, valor, nota_url, observacao }) {
  const next = clone()
  if (id) {
    const c = next.compras.find((c) => c.id === id)
    Object.assign(c, { data, tipo, fornecedor, valor: Number(valor), nota_url, observacao })
  } else {
    next.compras.push({ id: newId(), data, tipo, fornecedor, valor: Number(valor), nota_url: nota_url || null, observacao: observacao || null })
  }
  commit(next)
}

export function apagarCompra(id) {
  const next = clone()
  next.compras = next.compras.filter((c) => c.id !== id)
  commit(next)
}

export function salvarProducao({ data, itens, observacao }) {
  const next = clone()
  const producao_id = newId()
  next.producoes.push({ id: producao_id, data, observacao: observacao || null })
  for (const [produto_id, quantidade] of Object.entries(itens)) {
    const q = Number(quantidade)
    if (!q) continue
    next.itens_producao.push({ id: newId(), producao_id, produto_id, quantidade: q })
  }
  commit(next)
}

export function apagarProducao(id) {
  const next = clone()
  next.producoes = next.producoes.filter((p) => p.id !== id)
  next.itens_producao = next.itens_producao.filter((i) => i.producao_id !== id)
  commit(next)
}

export function detalheProducao(id) {
  const prod = db.producoes.find((p) => p.id === id)
  if (!prod) return null
  const itens = db.itens_producao.filter((i) => i.producao_id === id)
  return { ...prod, itens }
}

export function salvarPrecos(atualizacoes) {
  // atualizacoes: [{id, preco, preco_ifood}]
  const next = clone()
  for (const u of atualizacoes) {
    const p = next.produtos.find((p) => p.id === u.id)
    if (p) {
      p.preco = Number(u.preco)
      p.preco_ifood = u.preco_ifood === '' || u.preco_ifood == null ? null : Number(u.preco_ifood)
    }
  }
  commit(next)
}

export function salvarConfig(chave, valor) {
  const next = clone()
  next.configuracoes[chave] = String(valor)
  commit(next)
}

export function salvarMeta({ ym, meta_faturamento, meta_lucro }) {
  const next = clone()
  const mes = monthStart(ym)
  let m = next.metas.find((m) => monthKey(m.mes) === ym)
  if (m) {
    m.meta_faturamento = meta_faturamento === '' ? null : Number(meta_faturamento)
    m.meta_lucro = meta_lucro === '' ? null : Number(meta_lucro)
  } else {
    next.metas.push({ id: newId(), mes, meta_faturamento: meta_faturamento === '' ? null : Number(meta_faturamento), meta_lucro: meta_lucro === '' ? null : Number(meta_lucro) })
  }
  commit(next)
}

// ---------- AUTENTICAÇÃO (prévia local) ----------
export function autenticar(email, senha) {
  const lista = db.usuarios || []
  const u = lista.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase() && u.senha === senha)
  return u ? { nome: u.nome, email: u.email } : null
}

export function listarUsuarios() {
  return (db.usuarios || []).map((u) => ({ email: u.email, nome: u.nome }))
}

// ---------- PRODUTOS ----------
function slugify(txt) {
  return String(txt)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

export function adicionarProduto({ nome, preco, preco_ifood, custo_ingrediente, custo_embalagem }) {
  const next = clone()
  let base = slugify(nome) || 'produto'
  let slug = base
  let n = 2
  while (next.produtos.some((p) => p.slug === slug)) slug = `${base}_${n++}`
  next.produtos.push({
    id: newId(),
    slug,
    nome: nome.trim(),
    preco: Number(preco) || 0,
    preco_ifood: preco_ifood === '' || preco_ifood == null ? null : Number(preco_ifood),
    custo_ingrediente: Number(custo_ingrediente) || 0,
    custo_embalagem: Number(custo_embalagem) || 0,
    ativo: true,
  })
  commit(next)
}

export function atualizarProduto(id, { nome, preco, preco_ifood, custo_ingrediente, custo_embalagem, ativo }) {
  const next = clone()
  const p = next.produtos.find((p) => p.id === id)
  if (!p) return
  if (nome != null) p.nome = nome.trim()
  if (preco != null && preco !== '') p.preco = Number(preco)
  if (preco_ifood !== undefined) p.preco_ifood = preco_ifood === '' || preco_ifood == null ? null : Number(preco_ifood)
  if (custo_ingrediente !== undefined && custo_ingrediente !== '') p.custo_ingrediente = Number(custo_ingrediente)
  if (custo_embalagem !== undefined && custo_embalagem !== '') p.custo_embalagem = Number(custo_embalagem)
  if (ativo != null) p.ativo = ativo
  commit(next)
}

// ---------- MUTAÇÕES DE INGREDIENTES ----------
export function adicionarIngrediente({ nome, unidade, estoque_atual, estoque_minimo, consumo_semanal }) {
  const next = clone()
  if (!next.ingredientes) next.ingredientes = []
  next.ingredientes.push({
    id: newId(),
    nome: nome.trim(),
    unidade: unidade || '',
    estoque_atual: Number(estoque_atual) || 0,
    estoque_minimo: Number(estoque_minimo) || 0,
    consumo_semanal: Number(consumo_semanal) || 0,
  })
  commit(next)
}

export function atualizarIngrediente(id, campos) {
  const next = clone()
  const ing = (next.ingredientes || []).find((i) => i.id === id)
  if (!ing) return
  if (campos.nome != null) ing.nome = campos.nome.trim()
  if (campos.unidade != null) ing.unidade = campos.unidade
  for (const k of ['estoque_atual', 'estoque_minimo', 'consumo_semanal']) {
    if (campos[k] !== undefined && campos[k] !== '') ing[k] = Number(campos[k])
  }
  commit(next)
}

export function apagarIngrediente(id) {
  const next = clone()
  next.ingredientes = (next.ingredientes || []).filter((i) => i.id !== id)
  commit(next)
}

// Só dá pra apagar de vez se o produto nunca foi usado. Se já tem histórico,
// o certo é desativar (os dias antigos precisam continuar batendo).
export function produtoTemHistorico(id) {
  return db.itens_venda.some((i) => i.produto_id === id) || db.itens_producao.some((i) => i.produto_id === id)
}

export function apagarProduto(id) {
  if (produtoTemHistorico(id)) return false
  const next = clone()
  next.produtos = next.produtos.filter((p) => p.id !== id)
  commit(next)
  return true
}

function clone() {
  return JSON.parse(JSON.stringify(db))
}
