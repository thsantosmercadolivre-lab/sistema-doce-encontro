import { useState } from 'react'
import { useDb } from '../lib/useDb.js'
import { salvarProducao, apagarProducao, detalheProducao, producaoMes, producoesDoMes } from '../lib/store.js'
import { dataCurta, hojeISO, nomeMes } from '../lib/format.js'
import { Confirmar, SeletorMes, Vazio } from '../components/ui.jsx'

const vazioForm = (produtos) => ({ data: hojeISO(), itens: Object.fromEntries(produtos.map((p) => [p.id, 0])) })

export default function Producao({ ym, setYm }) {
  const db = useDb()
  const produtos = db.produtos.filter((p) => p.ativo)
  const [f, setF] = useState(() => vazioForm(produtos))
  const [apagarId, setApagarId] = useState(null)
  const [msg, setMsg] = useState('')

  const resumo = producaoMes(ym)
  const doMes = producoesDoMes(ym)

  function setItem(id, v) {
    setF((s) => ({ ...s, itens: { ...s.itens, [id]: Math.max(0, v) } }))
  }

  function salvar() {
    const algum = Object.values(f.itens).some((q) => Number(q) > 0)
    if (!algum) {
      alert('Coloque pelo menos uma quantidade produzida.')
      return
    }
    salvarProducao({ data: f.data, itens: f.itens })
    setF(vazioForm(produtos))
    setMsg('Produção lançada! O estoque e o total do mês já atualizaram.')
    setTimeout(() => setMsg(''), 2800)
  }

  const nomeProduto = (id) => db.produtos.find((p) => p.id === id)?.nome || '?'

  return (
    <div className="tela">
      <div className="tela-titulo">Produção</div>
      <div className="subtitulo">Marquem o dia que assaram e quanto saiu de cada coisa. O estoque do painel se atualiza sozinho.</div>
      {msg && <div className="card card-lilas" style={{ color: 'var(--roxo)', fontWeight: 700 }}>{msg}</div>}

      {/* FORMULÁRIO: marcar o dia + quantidades */}
      <div className="card">
        <div className="campo">
          <label>Dia da produção</label>
          <input type="date" value={f.data} onChange={(e) => setF((s) => ({ ...s, data: e.target.value }))} />
        </div>
        <div className="campo">
          <label>Quanto produziram?</label>
          {produtos.map((p) => (
            <div className="qtd-linha" key={p.id}>
              <div className="qtd-nome">{p.nome}</div>
              <div className="stepper">
                <button onClick={() => setItem(p.id, Number(f.itens[p.id] || 0) - 1)}>−</button>
                <input type="number" value={f.itens[p.id] || 0} onChange={(e) => setItem(p.id, Number(e.target.value))} />
                <button onClick={() => setItem(p.id, Number(f.itens[p.id] || 0) + 1)}>+</button>
              </div>
            </div>
          ))}
        </div>
        <button className="btn" onClick={salvar}>Salvar produção</button>
      </div>

      {/* VISÃO DO MÊS */}
      <div className="campo" style={{ margin: 0 }}>
        <label>Ver produção de</label>
        <SeletorMes ym={ym} setYm={setYm} />
      </div>

      <div className="card">
        <label>Produzido em {nomeMes(ym)}</label>
        {resumo.totalGeral === 0 ? (
          <Vazio>Nenhuma produção neste mês ainda.</Vazio>
        ) : (
          <>
            <div className="subtitulo" style={{ marginBottom: 4 }}>
              {resumo.diasDeProducao} {resumo.diasDeProducao === 1 ? 'dia' : 'dias'} de produção
            </div>
            {resumo.porProduto.filter((x) => x.total > 0 || x.ativo).map((x) => (
              <div className="linha-estoque" key={x.produto_id}>
                <div className="estoque-nome">{x.nome}</div>
                <span className="pill pill-ok">{x.total}</span>
              </div>
            ))}
            <div className="previa" style={{ marginTop: 12 }}>
              <div className="rotulo">Total produzido no mês</div>
              <div className="valor">{resumo.totalGeral} un</div>
            </div>
          </>
        )}
      </div>

      {/* DIAS LANÇADOS NO MÊS */}
      <div className="card">
        <label>Dias de produção em {nomeMes(ym)}</label>
        {doMes.length === 0 ? (
          <Vazio>Nenhuma produção lançada neste mês.</Vazio>
        ) : (
          doMes.map((pr) => {
            const det = detalheProducao(pr.id)
            const totalDia = det.itens.reduce((s, i) => s + i.quantidade, 0)
            const resumoTxt = det.itens.map((i) => `${i.quantidade} ${nomeProduto(i.produto_id)}`).join(' · ')
            return (
              <div className="lista-item" key={pr.id}>
                <div>
                  <div className="item-titulo">{dataCurta(pr.data)} · {totalDia} un</div>
                  <div className="item-sub">{resumoTxt || 'sem itens'}</div>
                </div>
                <button className="btn-link btn-erro-txt" onClick={() => setApagarId(pr.id)}>Apagar</button>
              </div>
            )
          })
        )}
      </div>

      <Confirmar
        aberto={!!apagarId}
        titulo="Apagar esta produção?"
        texto="O estoque do painel vai recalcular. Não dá pra desfazer."
        onNao={() => setApagarId(null)}
        onSim={() => { apagarProducao(apagarId); setApagarId(null) }}
      />
    </div>
  )
}
