import { useState } from 'react'
import { useDb } from '../lib/useDb.js'
import { salvarDia, diaExistente, detalheDia, apagarDia, resumoDia, taxaIfoodPct } from '../lib/store.js'
import { money, dataCurta, hojeISO } from '../lib/format.js'
import { Confirmar, Vazio } from '../components/ui.jsx'

const CATS = [
  { id: 'transporte', nome: 'Transporte', soBalcao: true },
  { id: 'comida', nome: 'Comida' },
  { id: 'taxa', nome: 'Taxa da maquininha' },
  { id: 'desconto', nome: 'Desconto dado' },
]

const vazioForm = (produtos) => ({
  data: hojeISO(),
  canal: 'balcao',
  itens: Object.fromEntries(produtos.map((p) => [p.id, 0])),
  ajuste: '',
  despesas: { transporte: '', comida: '', taxa: '', desconto: '' },
  observacao: '',
})

export default function LancarDia() {
  const db = useDb()
  const produtos = db.produtos.filter((p) => p.ativo)
  const [f, setF] = useState(() => vazioForm(produtos))
  const [editId, setEditId] = useState(null)
  const [apagarId, setApagarId] = useState(null)
  const [msg, setMsg] = useState('')

  const precoDe = (p) => (f.canal === 'ifood' ? (p.preco_ifood ?? p.preco) : p.preco)
  const bruto = produtos.reduce((s, p) => s + Number(f.itens[p.id] || 0) * precoDe(p), 0)
  const total = bruto + Number(f.ajuste || 0)
  const gastos = CATS.reduce((s, c) => {
    if (f.canal === 'ifood' && c.soBalcao) return s
    return s + Number(f.despesas[c.id] || 0)
  }, 0)
  const sobra = total - gastos

  function setItem(id, v) {
    setF((s) => ({ ...s, itens: { ...s.itens, [id]: Math.max(0, v) } }))
  }
  function setDespesa(id, v) {
    setF((s) => ({ ...s, despesas: { ...s.despesas, [id]: v } }))
  }

  function carregarParaEditar(dia_id) {
    const d = detalheDia(dia_id)
    setF({
      data: d.data,
      canal: d.canal,
      itens: Object.fromEntries(produtos.map((p) => [p.id, d.itens[p.id] || 0])),
      ajuste: d.ajuste || '',
      despesas: {
        transporte: d.despesas.transporte || '',
        comida: d.despesas.comida || '',
        taxa: d.despesas.taxa || '',
        desconto: d.despesas.desconto || '',
      },
      observacao: d.observacao || '',
    })
    setEditId(dia_id)
    setMsg('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function salvar() {
    const jaExiste = diaExistente(f.data, f.canal)
    if (jaExiste && jaExiste.id !== editId) {
      if (!confirm(`Já existe lançamento de ${f.canal === 'ifood' ? 'iFood' : 'Balcão'} em ${dataCurta(f.data)}. Substituir?`)) return
    }
    salvarDia({
      data: f.data,
      canal: f.canal,
      itens: f.itens,
      ajuste: Number(f.ajuste || 0),
      despesas: f.despesas,
      observacao: f.observacao,
    })
    setF(vazioForm(produtos))
    setEditId(null)
    setMsg('Dia salvo! Já apareceu no painel.')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const dias = [...db.dias_venda].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 12)

  return (
    <div className="tela">
      <div className="tela-titulo">Lançar dia</div>
      {msg && <div className="card card-lilas" style={{ color: 'var(--roxo)', fontWeight: 700 }}>{msg}</div>}

      <div className="card">
        {editId && <div className="info-ifood">✏️ Editando um dia já lançado</div>}
        <div className="campo">
          <label>Data</label>
          <input type="date" value={f.data} onChange={(e) => setF((s) => ({ ...s, data: e.target.value }))} />
        </div>

        <div className="campo">
          <label>Canal</label>
          <div className="toggle">
            <button className={f.canal === 'balcao' ? 'ativo' : ''} onClick={() => setF((s) => ({ ...s, canal: 'balcao' }))}>Balcão</button>
            <button className={f.canal === 'ifood' ? 'ativo' : ''} onClick={() => setF((s) => ({ ...s, canal: 'ifood' }))}>iFood</button>
          </div>
        </div>

        <div className="campo">
          <label>Quantos vocês venderam?</label>
          {produtos.map((p) => (
            <div className="qtd-linha" key={p.id}>
              <div>
                <div className="qtd-nome">{p.nome}</div>
                <div className="qtd-preco">{money(precoDe(p))} cada</div>
              </div>
              <div className="stepper">
                <button onClick={() => setItem(p.id, Number(f.itens[p.id] || 0) - 1)}>−</button>
                <input type="number" value={f.itens[p.id] || 0} onChange={(e) => setItem(p.id, Number(e.target.value))} />
                <button onClick={() => setItem(p.id, Number(f.itens[p.id] || 0) + 1)}>+</button>
              </div>
            </div>
          ))}
        </div>

        <div className="campo">
          <label>Vendas avulsas ou ajuste (R$)</label>
          <input type="number" step="0.01" value={f.ajuste} placeholder="pode ser negativo, ex: -18"
            onChange={(e) => setF((s) => ({ ...s, ajuste: e.target.value }))} />
        </div>

        <div className="campo">
          <label>Gastos do dia</label>
          <div className="linha-campos">
            {CATS.map((c) => {
              if (f.canal === 'ifood' && c.soBalcao) return null
              return (
                <div key={c.id}>
                  <label style={{ fontWeight: 600, fontSize: 12 }}>{c.nome}</label>
                  <input type="number" step="0.01" value={f.despesas[c.id]} placeholder="0,00"
                    onChange={(e) => setDespesa(c.id, e.target.value)} />
                </div>
              )
            })}
          </div>
          {f.canal === 'ifood' && (
            <div className="info-ifood">
              O iFood fica com {taxaIfoodPct().toFixed(1).replace('.', ',')}% disso — {money((total * taxaIfoodPct()) / 100)}.
              (No iFood a entrega é por conta deles, por isso não tem transporte.)
            </div>
          )}
        </div>

        {/* prévia ao vivo */}
        <div className="previa" style={{ marginBottom: 12 }}>
          <div>
            <div className="rotulo">Total do dia</div>
            <div className="valor">{money(total)}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="rotulo">Sobra</div>
            <div className="valor">{money(sobra)}</div>
          </div>
        </div>

        <button className="btn" onClick={salvar}>{editId ? 'Salvar alterações' : 'Salvar dia'}</button>
        {editId && (
          <button className="btn btn-sec" style={{ marginTop: 8 }} onClick={() => { setF(vazioForm(produtos)); setEditId(null) }}>
            Cancelar edição
          </button>
        )}
      </div>

      {/* últimos dias */}
      <div className="card">
        <label>Últimos dias lançados</label>
        {dias.length === 0 ? (
          <Vazio>Nenhum dia lançado ainda. Preencha acima para começar.</Vazio>
        ) : (
          dias.map((d) => {
            const rd = resumoDia(d)
            return (
              <div className="lista-item" key={d.id}>
                <div>
                  <div className="item-titulo">{dataCurta(d.data)} · {d.canal === 'ifood' ? 'iFood' : 'Balcão'}</div>
                  <div className="item-sub">sobra {money(rd.sobra)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="item-valor">{money(rd.faturamento)}</span>
                  <div className="acoes">
                    <button className="btn-link" onClick={() => carregarParaEditar(d.id)}>Editar</button>
                    <button className="btn-link btn-erro-txt" onClick={() => setApagarId(d.id)}>Apagar</button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      <Confirmar
        aberto={!!apagarId}
        titulo="Apagar este dia?"
        texto="O lançamento e os gastos dele somem do painel. Não dá pra desfazer."
        onNao={() => setApagarId(null)}
        onSim={() => { apagarDia(apagarId); setApagarId(null) }}
      />
    </div>
  )
}
