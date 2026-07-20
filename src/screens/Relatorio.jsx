import { useDb } from '../lib/useDb.js'
import { resumoMes, comprasMesPorTipo, despesasMesPorCategoria, estoque, meta, lucroPorProdutoMes, divisaoMes } from '../lib/store.js'
import { money, dataCurta, nomeMes } from '../lib/format.js'
import { SeletorMes, Vazio } from '../components/ui.jsx'

const CAT_NOME = { transporte: 'Transporte', comida: 'Comida', taxa: 'Taxa da maquininha', desconto: 'Desconto dado', outro: 'Outro' }

export default function Relatorio({ ym, setYm }) {
  useDb()
  const r = resumoMes(ym)
  const compras = comprasMesPorTipo(ym)
  const desp = despesasMesPorCategoria(ym)
  const est = estoque()
  const m = meta(ym)
  const lucro = lucroPorProdutoMes(ym)
  const div = divisaoMes(ym)

  // separa balcão / iFood
  const porCanal = { balcao: 0, ifood: 0 }
  r.resumos.forEach((d) => (porCanal[d.canal] += d.faturamento))
  const temIfood = porCanal.ifood > 0

  if (r.diasDeVenda === 0 && r.comprasMes === 0) {
    return (
      <div className="tela">
        <div className="tela-titulo">Relatório do mês</div>
        <div className="campo" style={{ margin: 0 }}><label>Mês</label><SeletorMes ym={ym} setYm={setYm} /></div>
        <div className="card"><Vazio>Nada lançado em {nomeMes(ym)} ainda.</Vazio></div>
      </div>
    )
  }

  return (
    <div className="tela">
      <div className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="tela-titulo">Relatório do mês</div>
        <div className="campo" style={{ margin: 0 }}><label>Mês</label><SeletorMes ym={ym} setYm={setYm} /></div>
        <button className="btn" onClick={() => window.print()}>📄 Baixar PDF</button>
      </div>

      <div className="print-only" style={{ marginBottom: 8 }}>
        <h2 style={{ color: 'var(--roxo)' }}>Doce Encontro — {nomeMes(ym)}</h2>
      </div>

      {/* resumo */}
      <div className="grid-3">
        <div className="card card-lilas card-grande"><span className="rotulo">Entrou de venda</span><span className="valor" style={{ color: 'var(--roxo)' }}>{money(r.entrou)}</span></div>
        <div className="card card-lilas card-grande"><span className="rotulo">Saiu de tudo</span><span className="valor" style={{ color: 'var(--roxo)' }}>{money(r.saiu)}</span></div>
        <div className="card card-roxo card-grande"><span className="rotulo">Sobrou no caixa</span><span className="valor">{money(r.sobrou)}</span></div>
      </div>

      {temIfood && (
        <div className="card">
          <label>Por canal</label>
          <div className="indicadores">
            <div className="indicador"><div className="rotulo">Balcão</div><div className="valor">{money(porCanal.balcao)}</div></div>
            <div className="indicador"><div className="rotulo">iFood</div><div className="valor">{money(porCanal.ifood)}</div></div>
          </div>
        </div>
      )}

      {/* tabela de dias */}
      <div className="card">
        <label>Dias de venda</label>
        <table>
          <thead><tr><th>Dia</th><th>Canal</th><th className="num">Faturou</th><th className="num">Gastou</th><th className="num">Sobrou</th></tr></thead>
          <tbody>
            {r.resumos.map((d) => (
              <tr key={d.id}>
                <td>{dataCurta(d.data)}</td>
                <td>{d.canal === 'ifood' ? 'iFood' : 'Balcão'}</td>
                <td className="num">{money(d.faturamento)}</td>
                <td className="num">{money(d.gastos_dia)}</td>
                <td className="num">{money(d.sobra)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* gastos por categoria */}
      <div className="card">
        <label>Gastos por categoria</label>
        <table>
          <tbody>
            {Object.entries(desp).filter(([, v]) => v > 0).map(([k, v]) => (
              <tr key={k}><td>{CAT_NOME[k]}</td><td className="num">{money(v)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* compras por tipo */}
      <div className="card">
        <label>Compras por tipo</label>
        <table>
          <tbody>
            <tr><td>Ingredientes</td><td className="num">{money(compras.ingrediente)}</td></tr>
            <tr><td>Embalagens</td><td className="num">{money(compras.embalagem)}</td></tr>
            {compras.outro > 0 && <tr><td>Outros</td><td className="num">{money(compras.outro)}</td></tr>}
          </tbody>
        </table>
      </div>

      {/* lucro por produto */}
      <div className="card">
        <label>Lucro por produto</label>
        {lucro.melhor && (
          <div className="subtitulo" style={{ marginBottom: 6 }}>
            Quem mais deu lucro no mês: <b style={{ color: 'var(--roxo)' }}>{lucro.melhor.nome}</b> ({money(lucro.melhor.lucro)})
          </div>
        )}
        <table>
          <thead>
            <tr><th>Produto</th><th className="num">Preço</th><th className="num">Custo</th><th className="num">Sobra/un</th><th className="num">Vend.</th><th className="num">Lucro</th></tr>
          </thead>
          <tbody>
            {lucro.linhas.map((l) => (
              <tr key={l.produto_id}>
                <td>{l.nome}</td>
                <td className="num">{money(l.preco)}</td>
                <td className="num">{money(l.custoUn)}</td>
                <td className="num">{money(l.lucroUn)}<br /><span style={{ color: 'var(--texto-suave)', fontSize: 11 }}>{l.margem.toFixed(0)}%</span></td>
                <td className="num">{l.vendidos}</td>
                <td className="num">{money(l.lucro)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="subtitulo" style={{ marginTop: 6 }}>Sobra por unidade = preço − custo (ingrediente + embalagem). O ajuste do dia não entra por produto.</div>
      </div>

      {/* divisão entre sócios */}
      {!div.negativo && div.sobrou > 0 && (
        <div className="card">
          <label>Divisão do mês</label>
          <table>
            <tbody>
              <tr><td>Sobrou no caixa</td><td className="num">{money(div.sobrou)}</td></tr>
              <tr><td>Reserva pra reinvestir ({div.reservaPct}%)</td><td className="num">{money(div.reserva)}</td></tr>
              <tr><td>Sobra pra dividir</td><td className="num">{money(div.aDistribuir)}</td></tr>
              {div.nomes.map((nome) => (
                <tr key={nome}><td>{nome}</td><td className="num">{money(div.porSocio)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* estoque fim do mês */}
      <div className="card">
        <label>Estoque no fim do mês</label>
        <table>
          <thead><tr><th>Produto</th><th className="num">Produziu</th><th className="num">Vendeu</th><th className="num">Sobrou</th></tr></thead>
          <tbody>
            {est.map((e) => (
              <tr key={e.produto_id}><td>{e.nome}</td><td className="num">{e.produzido}</td><td className="num">{e.vendido}</td><td className="num">{e.em_estoque}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* meta */}
      {m && m.meta_faturamento && (
        <div className="card">
          <label>Comparação com a meta</label>
          <table>
            <tbody>
              <tr><td>Meta de faturamento</td><td className="num">{money(m.meta_faturamento)}</td></tr>
              <tr><td>Faturou</td><td className="num">{money(r.entrou)}</td></tr>
              <tr><td>{r.entrou >= m.meta_faturamento ? 'Passou da meta em' : 'Falta'}</td><td className="num">{money(Math.abs(m.meta_faturamento - r.entrou))}</td></tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
