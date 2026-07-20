import { useDb } from '../lib/useDb.js'
import { resumoMes, comprasMesPorTipo, estoque, meta, alertasIngredientes, divisaoMes } from '../lib/store.js'
import { money, dataCurta, nomeMes } from '../lib/format.js'
import { SeletorMes, Vazio } from '../components/ui.jsx'

export default function Painel({ ym, setYm, irPara }) {
  useDb() // re-renderiza a cada mutação
  const r = resumoMes(ym)
  const compras = comprasMesPorTipo(ym)
  const est = estoque()
  const m = meta(ym)
  const alertas = alertasIngredientes()
  const div = divisaoMes(ym)

  const temDados = r.diasDeVenda > 0 || (r.comprasMes > 0)

  // melhor dia
  const melhor = r.resumos.reduce((best, d) => (!best || d.faturamento > best.faturamento ? d : best), null)

  // gráfico: agrupa por data somando canais
  const porData = {}
  r.resumos.forEach((d) => {
    if (!porData[d.data]) porData[d.data] = { data: d.data, balcao: 0, ifood: 0 }
    porData[d.data][d.canal] += d.faturamento
  })
  const dias = Object.values(porData).sort((a, b) => a.data.localeCompare(b.data))
  const temIfood = dias.some((d) => d.ifood > 0)
  const maxDia = Math.max(1, ...dias.map((d) => d.balcao + d.ifood))

  const negativo = est.some((e) => e.em_estoque < 0)

  return (
    <div className="tela">
      <div className="campo" style={{ margin: 0 }}>
        <label>Mês</label>
        <SeletorMes ym={ym} setYm={setYm} />
      </div>

      {/* alerta de ingredientes acabando */}
      {alertas.length > 0 && (
        <div className="card" style={{ borderColor: '#eab8b8', background: '#fdf3f3' }}>
          <label className="btn-erro-txt">⚠️ Ingredientes pra repor</label>
          {alertas.map((a) => (
            <div className="linha-estoque" key={a.id}>
              <div>
                <div className="estoque-nome">{a.nome}</div>
                <div className="estoque-num">
                  {a.nivel === 'critico'
                    ? `só ${a.estoque_atual} ${a.unidade} (mínimo ${a.estoque_minimo})`
                    : `${a.estoque_atual} ${a.unidade} — não dura a semana (gasta ~${a.consumo_semanal})`}
                </div>
              </div>
              <span className={`pill ${a.nivel === 'critico' ? 'pill-neg' : 'pill-ok'}`}>
                {a.nivel === 'critico' ? 'repor' : 'atenção'}
              </span>
            </div>
          ))}
          <button className="btn btn-sec" style={{ marginTop: 10 }} onClick={() => irPara('ajustes')}>Ver ingredientes</button>
        </div>
      )}

      {!temDados ? (
        <div className="card">
          <Vazio>
            Nenhum lançamento em {nomeMes(ym)} ainda.<br />
            Toque em <b>Lançar dia</b> para começar.
          </Vazio>
        </div>
      ) : (
        <>
          {/* 3 cartões grandes */}
          <div className="grid-3">
            <div className="card card-lilas card-grande">
              <span className="rotulo">Entrou de venda</span>
              <span className="valor" style={{ color: 'var(--roxo)' }}>{money(r.entrou)}</span>
            </div>
            <div className="card card-lilas card-grande">
              <span className="rotulo">Saiu de tudo</span>
              <span className="valor" style={{ color: 'var(--roxo)' }}>{money(r.saiu)}</span>
              <span className="subtitulo">gastos dos dias + compras do mês</span>
            </div>
            <div className="card card-roxo card-grande">
              <span className="rotulo">Sobrou no caixa</span>
              <span className="valor">{money(r.sobrou)}</span>
            </div>
          </div>

          {/* indicadores menores */}
          <div className="indicadores">
            <div className="indicador">
              <div className="rotulo">Média por dia de venda</div>
              <div className="valor">{money(r.mediaPorDia)}</div>
            </div>
            <div className="indicador">
              <div className="rotulo">Melhor dia</div>
              <div className="valor">{melhor ? money(melhor.faturamento) : '—'}</div>
              {melhor && <div className="subtitulo">{dataCurta(melhor.data)}</div>}
            </div>
            <div className="indicador">
              <div className="rotulo">Ingredientes</div>
              <div className="valor">{money(compras.ingrediente)}</div>
            </div>
            <div className="indicador">
              <div className="rotulo">Embalagens</div>
              <div className="valor">{money(compras.embalagem)}</div>
            </div>
          </div>

          {/* meta */}
          {m && m.meta_faturamento ? (
            <div className="card">
              <label style={{ marginBottom: 2 }}>Meta de faturamento</label>
              <div className="subtitulo">{money(r.entrou)} de {money(m.meta_faturamento)}</div>
              <div className="barra">
                <span style={{ width: `${Math.min(100, (r.entrou / m.meta_faturamento) * 100)}%` }} />
              </div>
              <div className="meta-frase">
                {r.entrou >= m.meta_faturamento
                  ? '🎉 Meta batida! Parabéns!'
                  : `Faltam ${money(m.meta_faturamento - r.entrou)} para a meta`}
              </div>
            </div>
          ) : null}

          {/* divisão entre os sócios */}
          <div className="card">
            <label>Divisão do mês</label>
            {div.negativo ? (
              <div className="aviso" style={{ marginTop: 8 }}>O mês fechou no vermelho — nada a dividir ainda.</div>
            ) : div.sobrou === 0 ? (
              <div className="subtitulo" style={{ marginTop: 6 }}>Ainda não sobrou nada pra dividir neste mês.</div>
            ) : (
              <>
                <div className="indicadores" style={{ marginTop: 4 }}>
                  <div className="indicador">
                    <div className="rotulo">Reserva pra reinvestir ({div.reservaPct}%)</div>
                    <div className="valor">{money(div.reserva)}</div>
                  </div>
                  <div className="indicador">
                    <div className="rotulo">Sobra pra dividir</div>
                    <div className="valor">{money(div.aDistribuir)}</div>
                  </div>
                </div>
                <div style={{ marginTop: 10 }}>
                  {div.nomes.map((nome) => (
                    <div className="linha-estoque" key={nome}>
                      <div className="estoque-nome">{nome}</div>
                      <span className="pill pill-ok">{money(div.porSocio)}</span>
                    </div>
                  ))}
                </div>
                <div className="subtitulo" style={{ marginTop: 8 }}>
                  Cada sócio pode tirar {money(div.porSocio)} este mês. Ajuste a reserva em Ajustes.
                </div>
              </>
            )}
          </div>

          {/* gráfico de barras */}
          <div className="card">
            <label>Faturamento por dia</label>
            <div className="grafico">
              {dias.map((d) => {
                const total = d.balcao + d.ifood
                return (
                  <div className="barra-dia" key={d.data} title={`${dataCurta(d.data)} — ${money(total)}`}>
                    <div className="barra-col" style={{ height: `${(total / maxDia) * 120}px` }}>
                      {d.balcao > 0 && <div className="barra-balcao" style={{ height: `${(d.balcao / total) * 100}%` }} />}
                      {d.ifood > 0 && <div className="barra-ifood" style={{ height: `${(d.ifood / total) * 100}%` }} />}
                    </div>
                    <span className="barra-rotulo">{dataCurta(d.data).split(' ')[1]}</span>
                  </div>
                )
              })}
            </div>
            {temIfood && (
              <div className="legenda">
                <span><i style={{ background: 'var(--roxo)' }} />Balcão</span>
                <span><i style={{ background: 'var(--roxo-claro)' }} />iFood</span>
              </div>
            )}
          </div>

          {/* estoque */}
          <div className="card">
            <label>Estoque agora</label>
            {negativo && (
              <div className="aviso" style={{ margin: '8px 0' }}>
                Vendeu mais do que consta produzido — falta lançar produção.
              </div>
            )}
            {est.map((e) => (
              <div className="linha-estoque" key={e.produto_id}>
                <div>
                  <div className="estoque-nome">{e.nome}</div>
                  <div className="estoque-num">produziu {e.produzido} · vendeu {e.vendido}</div>
                </div>
                <span className={`pill ${e.em_estoque < 0 ? 'pill-neg' : 'pill-ok'}`}>{e.em_estoque}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
