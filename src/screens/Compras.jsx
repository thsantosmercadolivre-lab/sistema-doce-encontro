import { useState } from 'react'
import { useDb } from '../lib/useDb.js'
import { salvarCompra, apagarCompra, comprasMesPorTipo, monthKey } from '../lib/store.js'
import { money, dataCurta, hojeISO, nomeMes } from '../lib/format.js'
import { Confirmar, SeletorMes, Vazio } from '../components/ui.jsx'

const TIPOS = [
  { id: 'ingrediente', nome: 'Ingrediente' },
  { id: 'embalagem', nome: 'Embalagem' },
  { id: 'outro', nome: 'Outro' },
]

// Comprime a foto no cliente antes de "subir" (máx ~1600px de largura).
// No Lovable isto vira upload pro bucket notas-fiscais; aqui guardamos o dataURL.
function comprimir(file) {
  return new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const max = 1600
      let { width, height } = img
      if (width > max) {
        height = Math.round((height * max) / width)
        width = max
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      canvas.getContext('2d').drawImage(img, 0, 0, width, height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.7))
    }
    img.src = url
  })
}

const vazioForm = () => ({ id: null, data: hojeISO(), tipo: 'ingrediente', fornecedor: '', valor: '', observacao: '', nota_url: null })

export default function Compras({ ym, setYm }) {
  const db = useDb()
  const [f, setF] = useState(vazioForm)
  const [apagarId, setApagarId] = useState(null)
  const [imgAberta, setImgAberta] = useState(null)

  const totais = comprasMesPorTipo(ym)
  const doMes = db.compras.filter((c) => monthKey(c.data) === ym).sort((a, b) => b.data.localeCompare(a.data))

  async function escolherFoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await comprimir(file)
    setF((s) => ({ ...s, nota_url: dataUrl }))
  }

  function salvar() {
    if (!f.valor || Number(f.valor) <= 0) {
      alert('Coloque o valor da compra para salvar.')
      return
    }
    salvarCompra({ ...f, valor: Number(f.valor) })
    setF(vazioForm())
  }

  return (
    <div className="tela">
      <div className="tela-titulo">Compras</div>

      <div className="card">
        <div className="linha-campos">
          <div>
            <label>Data</label>
            <input type="date" value={f.data} onChange={(e) => setF((s) => ({ ...s, data: e.target.value }))} />
          </div>
          <div>
            <label>Tipo</label>
            <select value={f.tipo} onChange={(e) => setF((s) => ({ ...s, tipo: e.target.value }))}>
              {TIPOS.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
            </select>
          </div>
        </div>
        <div className="campo">
          <label>Fornecedor</label>
          <input value={f.fornecedor} onChange={(e) => setF((s) => ({ ...s, fornecedor: e.target.value }))} placeholder="Ex: Atacadão" />
        </div>
        <div className="campo">
          <label>Valor (R$)</label>
          <input type="number" step="0.01" value={f.valor} onChange={(e) => setF((s) => ({ ...s, valor: e.target.value }))} placeholder="0,00" />
        </div>
        <div className="campo">
          <label>Observação</label>
          <textarea rows="2" value={f.observacao} onChange={(e) => setF((s) => ({ ...s, observacao: e.target.value }))} placeholder="O que comprou" />
        </div>
        <div className="campo">
          <label>Foto da nota fiscal</label>
          <input type="file" accept="image/*" capture="environment" onChange={escolherFoto} />
          {f.nota_url && <img src={f.nota_url} alt="nota" className="thumb" style={{ width: 80, height: 80, marginTop: 8 }} />}
        </div>
        <button className="btn" onClick={salvar}>{f.id ? 'Salvar alterações' : 'Salvar compra'}</button>
        {f.id && <button className="btn btn-sec" style={{ marginTop: 8 }} onClick={() => setF(vazioForm())}>Cancelar</button>}
      </div>

      <div className="campo" style={{ margin: 0 }}>
        <label>Ver compras de</label>
        <SeletorMes ym={ym} setYm={setYm} />
      </div>

      <div className="card">
        <div className="indicadores">
          <div className="indicador"><div className="rotulo">Ingredientes</div><div className="valor">{money(totais.ingrediente)}</div></div>
          <div className="indicador"><div className="rotulo">Embalagens</div><div className="valor">{money(totais.embalagem)}</div></div>
        </div>
      </div>

      <div className="card">
        <label>Compras de {nomeMes(ym)}</label>
        {doMes.length === 0 ? (
          <Vazio>Nenhuma compra neste mês. Registre acima quando comprar material.</Vazio>
        ) : (
          doMes.map((c) => (
            <div className="lista-item" key={c.id}>
              {c.nota_url ? (
                <img src={c.nota_url} className="thumb" alt="nota" onClick={() => setImgAberta(c.nota_url)} style={{ cursor: 'zoom-in' }} />
              ) : (
                <div className="thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🧾</div>
              )}
              <div style={{ flex: 1, marginLeft: 12 }}>
                <div className="item-titulo">{c.fornecedor || 'Sem fornecedor'}</div>
                <div className="item-sub">{dataCurta(c.data)} · {c.tipo}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="item-valor">{money(c.valor)}</div>
                <div className="acoes" style={{ justifyContent: 'flex-end' }}>
                  <button className="btn-link" onClick={() => setF({ ...c, valor: String(c.valor) })}>Editar</button>
                  <button className="btn-link btn-erro-txt" onClick={() => setApagarId(c.id)}>Apagar</button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {imgAberta && (
        <div className="modal-img" onClick={() => setImgAberta(null)}>
          <img src={imgAberta} alt="nota fiscal" />
        </div>
      )}

      <Confirmar
        aberto={!!apagarId}
        titulo="Apagar esta compra?"
        texto="Ela some do total do mês. Não dá pra desfazer."
        onNao={() => setApagarId(null)}
        onSim={() => { apagarCompra(apagarId); setApagarId(null) }}
      />
    </div>
  )
}
