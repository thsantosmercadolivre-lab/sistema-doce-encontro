import { useState } from 'react'
import { useDb } from '../lib/useDb.js'
import {
  atualizarProduto, adicionarProduto, apagarProduto, produtoTemHistorico, custoProduto,
  salvarConfig, salvarMeta, meta, resetDb, listarUsuarios, SENHA_PADRAO,
  listarIngredientes, adicionarIngrediente, atualizarIngrediente, apagarIngrediente,
} from '../lib/store.js'
import { money, nomeMes } from '../lib/format.js'
import { Confirmar, SeletorMes } from '../components/ui.jsx'

export default function Ajustes({ ym, setYm, sair }) {
  const db = useDb()
  const [comissao, setComissao] = useState(db.configuracoes.ifood_comissao_pct)
  const [taxaPag, setTaxaPag] = useState(db.configuracoes.ifood_taxa_pagamento_pct)
  const [reserva, setReserva] = useState(db.configuracoes.reserva_reinvestir_pct || '20')
  const mAtual = meta(ym)
  const [metaFat, setMetaFat] = useState(mAtual?.meta_faturamento ?? '')
  const [metaLucro, setMetaLucro] = useState(mAtual?.meta_lucro ?? '')
  const [msg, setMsg] = useState('')
  const [apagarProdId, setApagarProdId] = useState(null)

  // form de novo produto
  const [novo, setNovo] = useState({ nome: '', preco: '', preco_ifood: '', custo_ingrediente: '', custo_embalagem: '' })
  // form de novo ingrediente
  const [novoIng, setNovoIng] = useState({ nome: '', unidade: '', estoque_atual: '', estoque_minimo: '', consumo_semanal: '' })
  const [apagarIngId, setApagarIngId] = useState(null)

  function flash(t) { setMsg(t); setTimeout(() => setMsg(''), 2800) }

  function salvarProduto(p, campos) {
    atualizarProduto(p.id, campos)
    flash('Produto salvo. Os dias já lançados guardam o preço da época.')
  }

  function criarProduto() {
    if (!novo.nome.trim()) { alert('Dê um nome pro produto.'); return }
    adicionarProduto(novo)
    setNovo({ nome: '', preco: '', preco_ifood: '', custo_ingrediente: '', custo_embalagem: '' })
    flash('Produto novo adicionado! Já aparece em Lançar dia e Produção.')
  }

  function criarIngrediente() {
    if (!novoIng.nome.trim()) { alert('Dê um nome pro ingrediente.'); return }
    adicionarIngrediente(novoIng)
    setNovoIng({ nome: '', unidade: '', estoque_atual: '', estoque_minimo: '', consumo_semanal: '' })
    flash('Ingrediente cadastrado.')
  }

  function confirmarApagarProduto() {
    const ok = apagarProduto(apagarProdId)
    setApagarProdId(null)
    flash(ok ? 'Produto apagado.' : 'Esse produto já tem histórico — foi desativado no lugar de apagar.')
    if (!ok) atualizarProduto(apagarProdId, { ativo: false })
  }

  const usuarios = listarUsuarios()

  return (
    <div className="tela">
      <div className="tela-titulo">Ajustes</div>
      {msg && <div className="card card-lilas" style={{ color: 'var(--roxo)', fontWeight: 700 }}>{msg}</div>}

      {/* PRODUTOS */}
      <div className="card">
        <label>Produtos</label>
        <div className="subtitulo" style={{ marginBottom: 8 }}>
          Editar nome e preços, ligar/desligar, ou apagar. Os dias já lançados guardam o preço da época — mexer aqui não muda o passado.
        </div>
        {db.produtos.map((p) => (
          <ProdutoLinha key={p.id} p={p} onSalvar={salvarProduto} onApagar={() => setApagarProdId(p.id)} />
        ))}
      </div>

      {/* NOVO PRODUTO */}
      <div className="card">
        <label>Adicionar novo produto</label>
        <div className="subtitulo" style={{ marginBottom: 10 }}>Ex: pão de mel, trufa, bolo no pote… entra na hora em Lançar dia e Produção.</div>
        <div className="campo">
          <label style={{ fontWeight: 600, fontSize: 12 }}>Nome</label>
          <input value={novo.nome} onChange={(e) => setNovo((s) => ({ ...s, nome: e.target.value }))} placeholder="Nome do produto" />
        </div>
        <div className="linha-campos">
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Preço balcão (R$)</label>
            <input type="number" step="0.01" value={novo.preco} onChange={(e) => setNovo((s) => ({ ...s, preco: e.target.value }))} placeholder="0,00" />
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Preço iFood (opcional)</label>
            <input type="number" step="0.01" value={novo.preco_ifood} onChange={(e) => setNovo((s) => ({ ...s, preco_ifood: e.target.value }))} placeholder="deixe vazio" />
          </div>
        </div>
        <div className="linha-campos">
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Custo ingrediente/un (R$)</label>
            <input type="number" step="0.01" value={novo.custo_ingrediente} onChange={(e) => setNovo((s) => ({ ...s, custo_ingrediente: e.target.value }))} placeholder="0,00" />
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Custo embalagem/un (R$)</label>
            <input type="number" step="0.01" value={novo.custo_embalagem} onChange={(e) => setNovo((s) => ({ ...s, custo_embalagem: e.target.value }))} placeholder="0,00" />
          </div>
        </div>
        <button className="btn" style={{ marginTop: 4 }} onClick={criarProduto}>Adicionar produto</button>
      </div>

      {/* INGREDIENTES */}
      <div className="card">
        <label>Ingredientes (estoque e alerta)</label>
        <div className="subtitulo" style={{ marginBottom: 10 }}>
          Cadastre o que tem em casa, o mínimo pra não faltar e quanto gastam por semana. O painel avisa quando estiver acabando.
        </div>
        {listarIngredientes().map((ing) => (
          <IngredienteLinha key={ing.id} ing={ing} onApagar={() => setApagarIngId(ing.id)} onFlash={flash} />
        ))}
      </div>

      {/* NOVO INGREDIENTE */}
      <div className="card">
        <label>Adicionar ingrediente</label>
        <div className="campo" style={{ marginTop: 8 }}>
          <label style={{ fontWeight: 600, fontSize: 12 }}>Nome</label>
          <input value={novoIng.nome} onChange={(e) => setNovoIng((s) => ({ ...s, nome: e.target.value }))} placeholder="Ex: chocolate, açúcar…" />
        </div>
        <div className="linha-campos">
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Unidade</label>
            <input value={novoIng.unidade} onChange={(e) => setNovoIng((s) => ({ ...s, unidade: e.target.value }))} placeholder="caixa, kg, dúzia…" />
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Tem agora</label>
            <input type="number" step="0.01" value={novoIng.estoque_atual} onChange={(e) => setNovoIng((s) => ({ ...s, estoque_atual: e.target.value }))} placeholder="0" />
          </div>
        </div>
        <div className="linha-campos">
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Mínimo</label>
            <input type="number" step="0.01" value={novoIng.estoque_minimo} onChange={(e) => setNovoIng((s) => ({ ...s, estoque_minimo: e.target.value }))} placeholder="0" />
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Gasta por semana</label>
            <input type="number" step="0.01" value={novoIng.consumo_semanal} onChange={(e) => setNovoIng((s) => ({ ...s, consumo_semanal: e.target.value }))} placeholder="0" />
          </div>
        </div>
        <button className="btn" style={{ marginTop: 4 }} onClick={criarIngrediente}>Adicionar ingrediente</button>
      </div>

      {/* TAXAS IFOOD */}
      <div className="card">
        <label>Taxas do iFood</label>
        <div className="subtitulo" style={{ marginBottom: 8 }}>Vocês ainda não vendem por iFood — deixe aqui pronto pra quando começar.</div>
        <div className="linha-campos">
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Comissão (%)</label>
            <input type="number" step="0.1" value={comissao} onChange={(e) => setComissao(e.target.value)} />
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Taxa de pagamento (%)</label>
            <input type="number" step="0.1" value={taxaPag} onChange={(e) => setTaxaPag(e.target.value)} />
          </div>
        </div>
        <div className="subtitulo" style={{ margin: '6px 0 10px' }}>
          Juntas: {(parseFloat(comissao || 0) + parseFloat(taxaPag || 0)).toFixed(1).replace('.', ',')}% do valor do iFood.
        </div>
        <button className="btn" onClick={() => { salvarConfig('ifood_comissao_pct', comissao); salvarConfig('ifood_taxa_pagamento_pct', taxaPag); flash('Taxas do iFood salvas.') }}>
          Salvar taxas
        </button>
      </div>

      {/* META DO MÊS */}
      <div className="card">
        <label>Meta do mês</label>
        <div className="campo" style={{ margin: '8px 0' }}>
          <SeletorMes ym={ym} setYm={(v) => { setYm(v); const mm = meta(v); setMetaFat(mm?.meta_faturamento ?? ''); setMetaLucro(mm?.meta_lucro ?? '') }} />
        </div>
        <div className="linha-campos">
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Faturamento (R$)</label>
            <input type="number" step="0.01" value={metaFat} onChange={(e) => setMetaFat(e.target.value)} placeholder="0,00" />
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 12 }}>Lucro (R$)</label>
            <input type="number" step="0.01" value={metaLucro} onChange={(e) => setMetaLucro(e.target.value)} placeholder="0,00" />
          </div>
        </div>
        <button className="btn" style={{ marginTop: 4 }} onClick={() => { salvarMeta({ ym, meta_faturamento: metaFat, meta_lucro: metaLucro }); flash(`Meta de ${nomeMes(ym)} salva.`) }}>
          Salvar meta
        </button>
      </div>

      {/* DIVISÃO ENTRE SÓCIOS */}
      <div className="card">
        <label>Divisão entre os sócios</label>
        <div className="subtitulo" style={{ marginBottom: 8 }}>
          Quanto da sobra do mês fica guardado pra reinvestir (comprar material, crescer) antes de dividir o resto entre {listarUsuarios().length} sócios.
        </div>
        <div className="campo">
          <label style={{ fontWeight: 600, fontSize: 12 }}>Reserva pra reinvestir (%)</label>
          <input type="number" step="1" value={reserva} onChange={(e) => setReserva(e.target.value)} placeholder="20" />
        </div>
        <button className="btn" onClick={() => { salvarConfig('reserva_reinvestir_pct', reserva); flash('Reserva salva. A divisão do painel já usa esse valor.') }}>
          Salvar reserva
        </button>
      </div>

      {/* CONTAS */}
      <div className="card">
        <label>Contas de acesso</label>
        <div className="subtitulo" style={{ marginBottom: 8 }}>Senha de todas na prévia: <b>{SENHA_PADRAO}</b> (troque no Supabase ao subir).</div>
        {usuarios.map((u) => (
          <div className="lista-item" key={u.email}>
            <div>
              <div className="item-titulo">{u.nome}</div>
              <div className="item-sub">{u.email}</div>
            </div>
          </div>
        ))}
      </div>

      {/* PRÉVIA LOCAL */}
      <div className="card">
        <label>Prévia local</label>
        <div className="subtitulo" style={{ marginBottom: 10 }}>
          Esta é a versão de teste no chat. Recarregar volta tudo ao exemplo de julho.
        </div>
        <button className="btn btn-sec" onClick={() => { if (confirm('Voltar aos dados de exemplo de julho?')) resetDb() }}>
          Recarregar dados de exemplo
        </button>
        <button className="btn btn-perigo" style={{ marginTop: 8 }} onClick={sair}>Sair</button>
      </div>

      <Confirmar
        aberto={!!apagarProdId}
        titulo="Apagar este produto?"
        texto={apagarProdId && produtoTemHistorico(apagarProdId)
          ? 'Este produto já foi usado em vendas ou produção. Ele será desativado (some das telas novas) para os dias antigos continuarem batendo.'
          : 'O produto some das telas. Não dá pra desfazer.'}
        textoSim={apagarProdId && produtoTemHistorico(apagarProdId) ? 'Desativar' : 'Apagar'}
        onNao={() => setApagarProdId(null)}
        onSim={confirmarApagarProduto}
      />

      <Confirmar
        aberto={!!apagarIngId}
        titulo="Apagar este ingrediente?"
        texto="Ele some da lista e dos alertas. Não dá pra desfazer."
        onNao={() => setApagarIngId(null)}
        onSim={() => { apagarIngrediente(apagarIngId); setApagarIngId(null) }}
      />
    </div>
  )
}

function ProdutoLinha({ p, onSalvar, onApagar }) {
  const [nome, setNome] = useState(p.nome)
  const [preco, setPreco] = useState(p.preco)
  const [precoIfood, setPrecoIfood] = useState(p.preco_ifood ?? '')
  const [custoIng, setCustoIng] = useState(p.custo_ingrediente ?? '')
  const [custoEmb, setCustoEmb] = useState(p.custo_embalagem ?? '')

  const custoTotal = (Number(custoIng) || 0) + (Number(custoEmb) || 0)
  const sobra = (Number(preco) || 0) - custoTotal
  const margem = Number(preco) > 0 ? (sobra / Number(preco)) * 100 : 0

  return (
    <div style={{ padding: '12px 0', borderBottom: '1px solid var(--lilas-borda)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <input value={nome} onChange={(e) => setNome(e.target.value)} style={{ fontWeight: 700 }} />
      </div>
      <div className="linha-campos">
        <div>
          <label style={{ fontWeight: 600, fontSize: 12 }}>Balcão (R$)</label>
          <input type="number" step="0.01" value={preco} onChange={(e) => setPreco(e.target.value)} />
        </div>
        <div>
          <label style={{ fontWeight: 600, fontSize: 12 }}>iFood (R$)</label>
          <input type="number" step="0.01" value={precoIfood} onChange={(e) => setPrecoIfood(e.target.value)} placeholder="vazio" />
        </div>
      </div>
      <div className="linha-campos" style={{ marginTop: 10 }}>
        <div>
          <label style={{ fontWeight: 600, fontSize: 12 }}>Custo ingrediente/un</label>
          <input type="number" step="0.01" value={custoIng} onChange={(e) => setCustoIng(e.target.value)} placeholder="0,00" />
        </div>
        <div>
          <label style={{ fontWeight: 600, fontSize: 12 }}>Custo embalagem/un</label>
          <input type="number" step="0.01" value={custoEmb} onChange={(e) => setCustoEmb(e.target.value)} placeholder="0,00" />
        </div>
      </div>
      <div className="info-ifood" style={{ marginTop: 8 }}>
        Sobra por unidade: <b>{money(sobra)}</b> ({margem.toFixed(0)}%) — custo total {money(custoTotal)}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10 }}>
        <button className="btn btn-sec" style={{ flex: 1 }} onClick={() => onSalvar(p, { nome, preco, preco_ifood: precoIfood, custo_ingrediente: custoIng, custo_embalagem: custoEmb })}>Salvar</button>
        <button className="btn-link" onClick={() => onSalvar(p, { ativo: !p.ativo })}>{p.ativo ? 'Desativar' : 'Ativar'}</button>
        <button className="btn-link btn-erro-txt" onClick={onApagar}>Apagar</button>
      </div>
      {!p.ativo && <div className="subtitulo" style={{ marginTop: 6 }}>Desativado — não aparece em Lançar dia nem Produção.</div>}
    </div>
  )
}

function IngredienteLinha({ ing, onApagar, onFlash }) {
  const [tem, setTem] = useState(ing.estoque_atual)
  const [min, setMin] = useState(ing.estoque_minimo)
  const [semana, setSemana] = useState(ing.consumo_semanal)

  const baixo = Number(tem) <= Number(min)
  return (
    <div style={{ padding: '12px 0', borderBottom: '1px solid var(--lilas-borda)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <div className="qtd-nome">{ing.nome} <span style={{ color: 'var(--texto-suave)', fontWeight: 400, fontSize: 12 }}>({ing.unidade})</span></div>
        {baixo && <span className="pill pill-neg">repor</span>}
      </div>
      <div className="linha-campos">
        <div>
          <label style={{ fontWeight: 600, fontSize: 12 }}>Tem agora</label>
          <input type="number" step="0.01" value={tem} onChange={(e) => setTem(e.target.value)} />
        </div>
        <div>
          <label style={{ fontWeight: 600, fontSize: 12 }}>Mínimo</label>
          <input type="number" step="0.01" value={min} onChange={(e) => setMin(e.target.value)} />
        </div>
      </div>
      <div className="linha-campos" style={{ marginTop: 8 }}>
        <div>
          <label style={{ fontWeight: 600, fontSize: 12 }}>Gasta por semana</label>
          <input type="number" step="0.01" value={semana} onChange={(e) => setSemana(e.target.value)} />
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
          <button className="btn btn-sec" style={{ flex: 1 }} onClick={() => { atualizarIngrediente(ing.id, { estoque_atual: tem, estoque_minimo: min, consumo_semanal: semana }); onFlash('Ingrediente salvo.') }}>Salvar</button>
          <button className="btn-link btn-erro-txt" onClick={onApagar}>Apagar</button>
        </div>
      </div>
    </div>
  )
}
