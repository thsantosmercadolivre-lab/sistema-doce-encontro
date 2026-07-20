// Formatação brasileira (moeda e datas)

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function money(v) {
  return brl.format(Number(v || 0))
}

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

// 'YYYY-MM-DD' -> objeto Date local (sem fuso)
export function parseData(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// 'YYYY-MM-DD' -> 'seg 14/07'
export function dataCurta(str) {
  const dt = parseData(str)
  const dd = String(dt.getDate()).padStart(2, '0')
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  return `${DIAS[dt.getDay()]} ${dd}/${mm}`
}

// 'YYYY-MM-DD' -> '14/07/2026'
export function dataLonga(str) {
  const dt = parseData(str)
  const dd = String(dt.getDate()).padStart(2, '0')
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${dt.getFullYear()}`
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

// 'YYYY-MM' -> 'julho de 2026'
export function nomeMes(ym) {
  const [y, m] = ym.split('-').map(Number)
  return `${MESES[m - 1]} de ${y}`
}

export function hojeISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
