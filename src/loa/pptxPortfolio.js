// ===================================================== portfólio (PPTX) ===
// Exportação da subaba "Emendas" do RESULTADO LEXOR no layout do documento
// "Portfólio de Emendas PLOA" da Assessoria Parlamentar: slide 16:9 de
// 50,8 × 28,575 cm, capa e contracapa com a foto do Congresso, divisórias de
// seção em bege e páginas escuras (verde-quase-preto) por Comando Militar de
// Área, com bandeira, selo do tipo de emenda e totais.
//
// Tudo é desenhado aqui (caixas de texto, linhas e retângulos, como no
// documento de referência); da exportação comum vêm só a montagem do pacote,
// o brasão (rId9 em todo slide) e as bandeiras das UF.

import { baixarPacote, bandeirasDe, bytesDeUrl } from './pptx.js'
import fotoCongresso from './portfolio/congresso.jpg'

// ------------------------------------------------------------ medidas ---
const W = 50.8
const H = 28.575
const EMU = 360000
// Escala de desenho: 1 no portfólio próprio (50,8 cm); 2/3 quando as Seções
// III e IV entram no portfólio completo (33,867 cm) — posições e fontes juntas.
let K = 1
export const definirEscala = (k) => { K = k }
const cm = (v) => Math.round(v * K * EMU)
const REL_BRASAO = 'rId9'
const REL_FOTO = 'rIdFoto'

// Paleta e fontes do documento de referência.
export const C = {
  escuro: '1C2620', claro: 'F2F0EA', verde: '8FCBA2', cinza: 'A3B1A7',
  fonte: '93A399', linha: '3A4B40', linha2: '34443A', bege: 'EDEBE3',
  verdeEsc: '2F5A43', txtBege: '4F5E54', suave: 'D5DCD7',
}
export const F = { g: 'Space Grotesk', s: 'IBM Plex Sans', m: 'IBM Plex Mono' }

export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

// ------------------------------------------------------------ formas ---
let ID = 10
const novoId = () => ID++
export const reiniciarIds = () => { ID = 10 }

export function run({ t, sz = 1800, b, cor = C.claro, f = 's', spc }) {
  const fonte = F[f] || f
  return (
    `<a:r><a:rPr lang="pt-BR" sz="${Math.max(100, Math.round(sz * K))}"${b ? ' b="1"' : ''} kern="0"${spc ? ` spc="${Math.round(spc * K)}"` : ''} dirty="0">` +
    `<a:solidFill><a:srgbClr val="${cor}"/></a:solidFill>` +
    `<a:latin typeface="${fonte}"/><a:ea typeface="${fonte}"/><a:cs typeface="${fonte}"/>` +
    `</a:rPr><a:t>${esc(t)}</a:t></a:r>`
  )
}

// Caixa de texto: `paras` = [{ algn, lnSpc (%), runs: [...] }] (ou `runs` direto).
export function texto({ x, y, w, h, paras, runs, algn = 'l', anchor = 't', lnSpc, nome = 'Texto' }) {
  const ps = (paras || [{ runs, algn, lnSpc }]).map((p) =>
    `<a:p><a:pPr marL="0" indent="0" algn="${p.algn || algn}">` +
    (p.lnSpc || lnSpc ? `<a:lnSpc><a:spcPct val="${Math.round((p.lnSpc || lnSpc) * 1000)}"/></a:lnSpc>` : '') +
    (p.antes ? `<a:spcBef><a:spcPts val="${p.antes}"/></a:spcBef>` : '') +
    '<a:buNone/></a:pPr>' + p.runs.map(run).join('') + '</a:p>'
  ).join('')
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${novoId()}" name="${esc(nome)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm><a:off x="${cm(x)}" y="${cm(y)}"/><a:ext cx="${cm(w)}" cy="${cm(h)}"/></a:xfrm>` +
    '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr>' +
    '<p:txBody><a:bodyPr wrap="square" lIns="25400" tIns="25400" rIns="25400" bIns="25400" ' +
    `rtlCol="0" anchor="${anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${ps}</p:txBody></p:sp>`
  )
}

export function ret({ x, y, w, h, cor, alpha, nome = 'Forma' }) {
  const a = alpha != null ? `<a:alpha val="${alpha}"/>` : ''
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${novoId()}" name="${esc(nome)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm><a:off x="${cm(x)}" y="${cm(y)}"/><a:ext cx="${cm(w)}" cy="${cm(h)}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${cor}">${a}</a:srgbClr></a:solidFill>` +
    '<a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="pt-BR"/></a:p></p:txBody></p:sp>'
  )
}

// Degradê horizontal da capa (opaco à esquerda, transparente à direita).
export function degrade(w = W, h = H) {
  const gs = [[0, 100000], [38000, 94000], [70000, 35000], [100000, 10000]]
    .map(([pos, al]) => `<a:gs pos="${pos}"><a:srgbClr val="${C.escuro}"><a:alpha val="${al}"/></a:srgbClr></a:gs>`).join('')
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${novoId()}" name="Véu"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cm(w)}" cy="${cm(h)}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:gradFill rotWithShape="1"><a:gsLst>${gs}</a:gsLst>` +
    '<a:lin ang="0" scaled="0"/></a:gradFill><a:ln><a:noFill/></a:ln></p:spPr>' +
    '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="pt-BR"/></a:p></p:txBody></p:sp>'
  )
}

export function img({ rel, x, y, w, h, nome = 'Imagem', recorte }) {
  return (
    `<p:pic><p:nvPicPr><p:cNvPr id="${novoId()}" name="${esc(nome)}" descr="${esc(nome)}"/>` +
    '<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>' +
    `<p:blipFill><a:blip r:embed="${rel}"/>${recorte ? `<a:srcRect t="${recorte}" b="${recorte}"/>` : ''}` +
    '<a:stretch><a:fillRect/></a:stretch></p:blipFill>' +
    `<p:spPr><a:xfrm><a:off x="${cm(x)}" y="${cm(y)}"/><a:ext cx="${cm(w)}" cy="${cm(h)}"/></a:xfrm>` +
    '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>'
  )
}

// Linha (traço) horizontal ou vertical com espessura em pt.
export function traco({ x, y, w = 0, h = 0, cor, pt = 1 }) {
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${novoId()}" name="Linha"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm><a:off x="${cm(x)}" y="${cm(y)}"/><a:ext cx="${cm(w)}" cy="${cm(h)}"/></a:xfrm>` +
    '<a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:noFill/>' +
    `<a:ln w="${Math.round(pt * 12700)}"><a:solidFill><a:srgbClr val="${cor}"/></a:solidFill></a:ln></p:spPr>` +
    '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="pt-BR"/></a:p></p:txBody></p:sp>'
  )
}

const brasao = (x, y, lado = 3.39) => img({ rel: REL_BRASAO, x, y, w: lado, h: lado, nome: 'Brasão' })

// ------------------------------------------------------------ números ---
export const intBR = (v) => Math.round(v || 0).toLocaleString('pt-BR')
export function curto(v) {
  const a = Math.abs(v || 0)
  if (a >= 1e9) return `R$ ${(v / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bi`
  if (a >= 1e6) return `R$ ${(v / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mi`
  if (a >= 1e3) return `R$ ${Math.round(v / 1e3).toLocaleString('pt-BR')} mil`
  return `R$ ${intBR(v)}`
}
export const POR_EXTENSO = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez']
const extenso = (n) => (n >= 0 && n <= 10 ? POR_EXTENSO[n] : String(n))
const listaE = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`)

// Quantas linhas um texto ocupa numa coluna (estimativa conservadora).
function linhas(t, larg, cmPorChar) {
  const cap = Math.max(1, Math.floor((larg - 0.2) / cmPorChar))
  return Math.max(1, Math.ceil(String(t || '').length / cap))
}

// ---------------------------------------------------------- slides fixos ---
function capa(d) {
  const k = d.capa || {}
  const corpo = [
    img({ rel: REL_FOTO, x: 0, y: 0, w: W, h: H, nome: 'Congresso Nacional', recorte: 7813 }),
    degrade(),
    brasao(2.96, 2.33, 3.17),
    texto({ x: 6.88, y: 2.96, w: 17.44, h: 2.01, lnSpc: 116.129,
      runs: [{ t: 'ASSESSORIA PARLAMENTAR DO GABINETE DO COMANDANTE DO EXÉRCITO', sz: 1800, f: 'm', spc: 216 }] }),
    texto({ x: 2.96, y: 6.08, w: 29.1, h: 1.06,
      runs: [{ t: `PORTFÓLIO DE RESULTADOS · PLOA ${k.ano || ''}`.trim(), sz: 2100, f: 'm', spc: 294, cor: C.verde }] }),
    texto({ x: 2.96, y: 7.78, w: 27.25, h: 10.37, lnSpc: 76.772,
      runs: [{ t: 'Captação de emendas parlamentares', sz: 9900, b: true, f: 'g', spc: -198 }] }),
    ret({ x: 2.96, y: 19.53, w: 26.46, h: 0.05, cor: C.verde }),
    texto({ x: 2.96, y: 20.43, w: 8.56, h: 2.26, runs: [{ t: curto(k.valor), sz: 4800, b: true, f: 'g', cor: C.verde }] }),
    texto({ x: 2.96, y: 22.58, w: 8.56, h: 0.99, runs: [{ t: 'indicados ao Exército', sz: 1950, cor: C.suave }] }),
    texto({ x: 12.23, y: 20.43, w: 3.9, h: 2.26, runs: [{ t: intBR(k.emendas), sz: 4800, b: true, f: 'g' }] }),
    texto({ x: 12.23, y: 22.58, w: 3.9, h: 0.99, runs: [{ t: 'emendas', sz: 1950, cor: C.suave }] }),
    texto({ x: 16.56, y: 20.43, w: 4.96, h: 2.26, runs: [{ t: intBR(k.parlamentares), sz: 4800, b: true, f: 'g' }] }),
    texto({ x: 16.56, y: 22.58, w: 4.96, h: 0.99, runs: [{ t: 'parlamentares', sz: 1950, cor: C.suave }] }),
    texto({ x: 2.96, y: 25.16, w: 44.0, h: 1.19,
      runs: [{ t: '“Cooperando com o Legislativo, fortalecendo o Brasil.”', sz: 2400, cor: C.suave }] }),
  ].join('')
  return { cru: true, fundo: C.escuro, corpo, imagens: [d.fotoImagem] }
}

function contracapa(d) {
  const corpo = [
    img({ rel: REL_FOTO, x: 0, y: 0, w: W, h: H, nome: 'Congresso Nacional', recorte: 7813 }),
    ret({ x: 0, y: 0, w: W, h: H, cor: C.escuro, alpha: 82000, nome: 'Véu' }),
    brasao(22.75, 7.26, 5.29),
    texto({ x: 4.96, y: 13.82, w: 40.88, h: 5.44, algn: 'ctr', lnSpc: 82.286, runs: [
      { t: '“Cooperando com o Legislativo, ', sz: 7200, b: true, f: 'g' },
      { t: 'fortalecendo o Brasil.', sz: 7200, b: true, f: 'g', cor: C.verde },
      { t: '”', sz: 7200, b: true, f: 'g' },
    ] }),
    texto({ x: 9.06, y: 20.43, w: 32.69, h: 0.99, algn: 'ctr',
      runs: [{ t: 'ASSESSORIA PARLAMENTAR DO GABINETE DO COMANDANTE DO EXÉRCITO', sz: 1950, f: 'm', spc: 234, cor: C.suave }] }),
  ].join('')
  return { cru: true, fundo: C.escuro, corpo, imagens: [d.fotoImagem] }
}

// Divisória de seção (fundo bege).
function divisoria({ secao, titulo, sub, grande = 'esq', extra = '' }) {
  const corpo = [
    texto({ x: 2.96, y: 2.24, w: 8, h: 0.93, runs: [{ t: `SEÇÃO ${secao}`, sz: 1800, f: 'm', spc: 216, cor: C.verdeEsc }] }),
    brasao(44.45, 0.95),
    grande === 'esq'
      ? texto({ x: 2.96, y: 9.31, w: 18.04, h: 6.46, runs: [{ t: secao, sz: 22500, b: true, f: 'g', cor: C.verdeEsc }] }) +
        texto({ x: 2.96, y: 16.72, w: 16.9, h: 7.09, lnSpc: 86,
          runs: [{ t: titulo, sz: 6600, b: true, f: 'g', spc: -132, cor: C.escuro }] }) +
        texto({ x: 2.96, y: 24.45, w: 16.9, h: 2.33, runs: [{ t: sub, sz: 2250, cor: C.txtBege }] })
      : texto({ x: 2.96, y: 20.32, w: 8.4, h: 6.46, runs: [{ t: secao, sz: 22500, b: true, f: 'g', cor: C.verdeEsc }] }) +
        texto({ x: 11.87, y: 17.08, w: 29.98, h: 6.33, anchor: 'b', lnSpc: 86,
          runs: [{ t: titulo, sz: 9000, b: true, f: 'g', spc: -180, cor: C.escuro }] }) +
        texto({ x: 11.87, y: 24.15, w: 29.98, h: 2.62, runs: [{ t: sub, sz: 2550, cor: C.txtBege }] }),
    extra,
  ].join('')
  return { cru: true, fundo: C.bege, corpo }
}

// Gráfico de barras (formas) do total impositivo por C Mil A, RP6 + RP7.
function graficoCmila(cmilas) {
  const ord = [...cmilas].sort((a, b) => b.total - a.total)
  const max = Math.max(1, ...ord.map((c) => c.total))
  const X0 = 21.91, XB = 25.72, LMAX = 16.46, PASSO = Math.min(1.745, 14.2 / Math.max(1, ord.length))
  const partes = [
    ret({ x: X0, y: 9.37, w: 0.64, h: 0.64, cor: C.verdeEsc }),
    texto({ x: X0 + 0.95, y: 9.25, w: 5.02, h: 0.99, runs: [{ t: 'RP6 · individual', sz: 1950, cor: C.txtBege }] }),
    ret({ x: 28.51, y: 9.37, w: 0.64, h: 0.64, cor: C.verde }),
    texto({ x: 29.47, y: 9.25, w: 4.67, h: 0.99, runs: [{ t: 'RP7 · bancada', sz: 1950, cor: C.txtBege }] }),
  ]
  ord.forEach((c, i) => {
    const y = 10.93 + i * PASSO
    const w6 = (c.rp6 / max) * LMAX
    const w7 = (c.rp7 / max) * LMAX
    partes.push(texto({ x: X0, y: y + 0.16, w: 3.6, h: 1.06, runs: [{ t: c.cmila, sz: 2100, b: true, f: 'm', cor: C.escuro }] }))
    if (w6 > 0) partes.push(ret({ x: XB, y, w: Math.max(0.08, w6), h: 1.27, cor: C.verdeEsc }))
    if (w7 > 0) partes.push(ret({ x: XB + w6, y, w: Math.max(0.08, w7), h: 1.27, cor: C.verde }))
    partes.push(texto({ x: 42.31, y: y + 0.09, w: 5.53, h: 1.19, algn: 'r',
      runs: [{ t: curto(c.total), sz: 2400, b: true, f: 'g', cor: C.escuro }] }))
  })
  const yT = 10.93 + ord.length * PASSO + 0.35
  partes.push(ret({ x: X0, y: yT, w: 25.93, h: 0.05, cor: C.escuro }))
  partes.push(texto({ x: X0, y: yT + 0.48, w: 10, h: 1.19, runs: [{ t: 'Total impositivas', sz: 2100, b: true, cor: C.escuro }] }))
  partes.push(texto({ x: 38.3, y: yT + 0.48, w: 9.54, h: 1.19, algn: 'r',
    runs: [{ t: curto(ord.reduce((s, c) => s + c.total, 0)), sz: 2400, b: true, f: 'g', cor: C.escuro }] }))
  return partes.join('')
}

// --------------------------------------------- páginas escuras (tabelas) ---
// Colunas do portfólio (x, largura, alinhamento, cm por caractere a 18 pt).
const COLS_CMILA = [
  { id: 'emenda', rot: 'EMENDA', x: 2.54, w: 4.07, cpc: 0.36 },
  { id: 'om', rot: 'OM', x: 6.99, w: 7.28, cpc: 0.36 },
  { id: 'objeto', rot: 'OBJETO', x: 14.34, w: 18.42, cpc: 0.335 },
  { id: 'autor', rot: 'AUTOR', x: 32.97, w: 11.06, cpc: 0.335 },
  { id: 'valor', rot: 'VALOR (R$)', x: 43.31, w: 4.95, algn: 'r', cpc: 0.36 },
]
const COLS_ORGAO = [
  { id: 'emenda', rot: 'EMENDA', x: 2.54, w: 6.0, cpc: 0.36 },
  { id: 'autor', rot: 'AUTOR', x: 9.5, w: 26.0, cpc: 0.36 },
  { id: 'valor', rot: 'VALOR (R$)', x: 39.31, w: 8.95, algn: 'r', cpc: 0.36 },
]

const BASE = 25.55 // limite inferior do conteúdo (o rodapé fica em 26,06)
const LINHA_TXT = 0.84

function autorRuns(l) {
  const nome = [l.autorCasa, l.autorNome].filter(Boolean).join(' ') || l.autor || '—'
  return [{ t: nome, sz: 1800 }, ...(l.autorPartido ? [{ t: ` · ${l.autorPartido}`, sz: 1800, cor: C.cinza }] : [])]
}

// Prepara as linhas de uma tabela (estado + RP) com a altura de cada uma.
function linhasDaTabela(t, cols) {
  return t.linhas.map((l) => {
    const cel = {
      emenda: [{ t: l.emenda || '—', sz: 1800, f: 'm', cor: C.cinza }],
      om: [{ t: l.om || '—', sz: 1800, b: true }],
      objeto: [{ t: l.objeto || 'Objeto a definir', sz: 1800 }],
      autor: autorRuns(l),
      valor: [{ t: intBR(l.valor), sz: 1800, b: true, f: 'm' }],
    }
    const n = Math.max(...cols.map((c) => linhas(cel[c.id].map((r) => r.t).join(''), c.w, c.cpc)))
    return { cel, n, h: 1.27 + (n - 1) * LINHA_TXT }
  })
}

const H_CAB_BLOCO = 1.54 // cabeçalho do estado (bandeira + nome + selo) até a 1ª linha
const H_TOTAL = 1.46 // linha do total + respiro até o próximo bloco

function alturaTabela(t) { return H_CAB_BLOCO + t.rows.reduce((s, r) => s + r.h, 0) + 0.11 + H_TOTAL }

function desenharCabecalhoBloco(p, bl, t, y, cont) {
  const partes = []
  let x = 2.54
  if (bl.bandeira) {
    partes.push(ret({ x, y, w: 1.43, h: 1.01, cor: 'FFFFFF', alpha: 0 }))
    partes.push(img({ rel: `rIdUF${bl.uf}`, x, y, w: 1.43, h: 1.01, nome: `Bandeira ${bl.nome}` }))
    p.imagens.set(bl.uf, bl.bandeira)
    x = 4.5
  }
  const wNome = 0.64 * bl.nome.length + 0.2
  partes.push(texto({ x, y: y - 0.1, w: wNome, h: 1.32, runs: [{ t: bl.nome, sz: 2700, b: true, f: 'g' }] }))
  const xChip = x + wNome + 0.3
  const wChip = 0.418 * t.chip.length + 0.42
  partes.push(ret({ x: xChip, y: y - 0.01, w: wChip, h: 1.03, cor: C.verde }))
  partes.push(texto({ x: xChip + 0.32, y: y + 0.1, w: wChip - 0.42, h: 0.93,
    runs: [{ t: t.chip, sz: 1800, f: 'm', cor: C.escuro }] }))
  if (cont) partes.push(texto({ x: xChip + wChip + 0.3, y: y + 0.1, w: 3, h: 0.93, runs: [{ t: '(cont.)', sz: 1800, cor: C.cinza }] }))
  return partes.join('')
}

function desenharLinhas(rows, cols, y) {
  const partes = []
  for (const r of rows) {
    for (const c of cols) {
      partes.push(texto({ x: c.x, y, w: c.w, h: 0.93 + (r.n - 1) * LINHA_TXT, algn: c.algn || 'l', lnSpc: 100.645, runs: r.cel[c.id] }))
    }
    partes.push(ret({ x: 2.54, y: y + r.h - 0.23, w: 45.72, h: 0.03, cor: C.linha2 }))
    y += r.h
  }
  return { xml: partes.join(''), y }
}

function desenharTotal(t, rotulo, y) {
  return (
    texto({ x: 25, y, w: 18.2, h: 0.93, algn: 'r', runs: [{ t: rotulo, sz: 1800, cor: C.cinza }] }) +
    texto({ x: 43.31, y, w: 4.95, h: 0.93, algn: 'r', runs: [{ t: intBR(t.total), sz: 1800, b: true, f: 'm', cor: C.verde }] })
  )
}

// Cabeçalho das páginas escuras (rótulo da seção, contador e brasão) e
// cabeçalho das colunas.
function topoEscuro(secaoRot, contador) {
  return (
    texto({ x: 2.54, y: 2.02, w: 30, h: 0.93, runs: [{ t: secaoRot, sz: 1800, f: 'm', spc: 216, cor: C.verde }] }) +
    (contador ? texto({ x: 38.5, y: 2.02, w: 5.95, h: 0.93, algn: 'r', runs: [{ t: contador, sz: 1800, f: 'm', cor: C.cinza }] }) : '') +
    brasao(44.87, 0.74)
  )
}
function cabecalhoColunas(cols, y) {
  return cols.map((c) => texto({ x: c.x, y, w: c.w, h: 0.93, algn: c.algn || 'l',
    runs: [{ t: c.rot, sz: 1800, f: 'm', spc: 144, cor: C.cinza }] })).join('') +
    ret({ x: 2.54, y: y + 1.13, w: 45.72, h: 0.03, cor: C.linha })
}
function rodape(d, nota) {
  return (
    (nota ? texto({ x: 2.54, y: 26.06, w: 28, h: 0.93, runs: [{ t: nota, sz: 1800, cor: C.fonte }] }) : '') +
    texto({ x: 30.5, y: 26.06, w: 17.76, h: 0.93, algn: 'r',
      runs: [{ t: `Fonte: SIGA Brasil · extraído em ${d.dataDados}`, sz: 1800, cor: C.fonte }] })
  )
}

// Cabeçalho grande da 1ª página de um grupo (C Mil A ou órgão).
function cabecalhoGrande(g) {
  const wSig = 2.35 * g.sigla.length + 0.6
  const xNome = 2.54 + wSig + 0.4
  const wNome = 31.9 - xNome
  const nNome = linhas(g.nome, wNome, 0.78)
  const nSub = linhas(g.sub, wNome, 0.4)
  const alto = nNome > 1 || nSub > 1
  const yNome = alto ? 3.81 : 4.26
  const hNome = nNome > 1 ? 2.77 : 1.44
  const ySub = yNome + hNome + 0.1
  const yv = 4.24
  return [
    texto({ x: 2.54, y: 3.81, w: wSig, h: 2.98, runs: [{ t: g.sigla, sz: 9600, b: true, f: 'g', spc: -192, cor: C.verde }] }),
    texto({ x: xNome, y: yNome, w: wNome, h: hNome, lnSpc: 86, runs: [{ t: g.nome, sz: 3600, b: true, f: 'g' }] }),
    texto({ x: xNome, y: ySub, w: wNome, h: 0.99 * nSub, runs: [{ t: g.sub, sz: 1950, cor: C.cinza }] }),
    texto({ x: 32.3, y: yv, w: 8.4, h: 0.93, runs: [{ t: 'TOTAL', sz: 1800, f: 'm', spc: 144, cor: C.cinza }] }),
    texto({ x: 32.3, y: yv + 0.82, w: 8.4, h: 1.74, runs: [{ t: curto(g.total), sz: 4200, b: true, f: 'g', cor: C.verde }] }),
    texto({ x: 40.94, y: yv, w: 4.2, h: 0.93, runs: [{ t: 'EMENDAS', sz: 1800, f: 'm', spc: 144, cor: C.cinza }] }),
    texto({ x: 40.94, y: yv + 0.82, w: 4.2, h: 1.74, runs: [{ t: intBR(g.emendas), sz: 4200, b: true, f: 'g' }] }),
    texto({ x: 45.24, y: yv, w: 4.2, h: 0.93, runs: [{ t: 'AUTORES', sz: 1800, f: 'm', spc: 144, cor: C.cinza }] }),
    texto({ x: 45.24, y: yv + 0.82, w: 4.2, h: 1.74, runs: [{ t: intBR(g.autores), sz: 4200, b: true, f: 'g' }] }),
    ret({ x: 2.54, y: 7.32 + g.dy, w: 45.72, h: 0.05, cor: C.verde }),
  ].join('')
}
// Deslocamento vertical da 1ª página quando o nome (ou a lista de UF) ocupa
// duas linhas: a linha verde e a tabela descem para não encostar no texto.
function deslocamento(g) {
  const wSig = 2.35 * g.sigla.length + 0.6
  const wNome = 31.9 - (2.54 + wSig + 0.4)
  const nNome = linhas(g.nome, wNome, 0.78)
  const nSub = linhas(g.sub, wNome, 0.4)
  return nNome > 1 ? 0.95 : nSub > 1 ? 0.45 : 0
}
function cabecalhoContinuacao(g) {
  const wSig = 1.2 * g.sigla.length + 0.4
  const wNome = 0.6 * g.nome.length + 0.3
  return [
    texto({ x: 2.54, y: 3.81, w: wSig, h: 1.8, runs: [{ t: g.sigla, sz: 4800, b: true, f: 'g', cor: C.verde }] }),
    texto({ x: 2.54 + wSig + 0.4, y: 4.3, w: wNome, h: 1.32, runs: [{ t: g.nome, sz: 2700, f: 'g' }] }),
    texto({ x: 2.54 + wSig + 0.4 + wNome + 0.2, y: 4.54, w: 5, h: 0.99, runs: [{ t: '(continuação)', sz: 1950, cor: C.cinza }] }),
    ret({ x: 2.54, y: 6.05, w: 45.72, h: 0.05, cor: C.verde }),
  ].join('')
}

// Pagina um grupo (C Mil A ou órgão): blocos = estados, cada um com as suas
// tabelas (RP6 antes de RP7). Um estado nunca é dividido entre slides; só um
// estado maior que um slide inteiro é quebrado por linha, com "(cont.)".
function paginasDoGrupo(g, cols, secaoRot, d) {
  g.dy = deslocamento(g)
  const topo1 = 9.7 + g.dy
  const paginas = []
  let pag = null
  const nova = () => {
    const primeira = paginas.length === 0
    pag = { primeira, partes: [], imagens: new Map(), y: primeira ? topo1 : 8.43 }
    paginas.push(pag)
  }
  nova()
  for (const bl of g.blocos) {
    const hBloco = bl.tabelas.reduce((s, t) => s + alturaTabela(t), 0)
    const topo = pag.primeira ? topo1 : 8.43
    if (pag.y + hBloco > BASE && pag.y > topo + 0.01) nova()
    for (const t of bl.tabelas) {
      let i = 0
      let cont = false
      while (i < t.rows.length) {
        // cabe o cabeçalho do bloco + ao menos uma linha?
        if (pag.y + H_CAB_BLOCO + t.rows[i].h > BASE) nova()
        pag.partes.push(desenharCabecalhoBloco(pag, bl, t, pag.y, cont))
        pag.y += H_CAB_BLOCO
        let j = i
        let soma = 0
        while (j < t.rows.length && pag.y + soma + t.rows[j].h <= BASE - (j === t.rows.length - 1 ? 1.1 : 0)) soma += t.rows[j++].h
        // (a última linha só entra se couber também o total logo abaixo dela,
        // então o total nunca fica sozinho na página seguinte)
        if (j === i) j = i + 1
        const { xml, y } = desenharLinhas(t.rows.slice(i, j), cols, pag.y)
        pag.partes.push(xml)
        pag.y = y
        if (j >= t.rows.length) {
          pag.partes.push(desenharTotal(t, `Total ${bl.nome} · ${t.rp === '7' ? 'RP 7' : 'RP 6'}`, pag.y + 0.11))
          pag.y += 0.11 + H_TOTAL
        } else {
          nova()
          cont = true
        }
        i = j
      }
    }
  }
  const n = paginas.length
  return paginas.map((p, k) => {
    const corpo = [
      topoEscuro(secaoRot, n > 1 ? `${k + 1} / ${n}` : ''),
      p.primeira ? cabecalhoGrande(g) : cabecalhoContinuacao(g),
      cabecalhoColunas(cols, p.primeira ? 7.91 + g.dy : 6.63),
      ...p.partes,
      rodape(d),
    ].join('')
    const imagens = [...p.imagens].map(([uf, bytes]) => ({ rel: `rIdUF${uf}`, arquivo: `bandeira-${uf}.png`, bytes }))
    return { cru: true, fundo: C.escuro, corpo, imagens }
  })
}

// Tabela das emendas de comissão (uma linha por emenda, maiores primeiro).
const COLS_COM = [
  { id: 'emenda', rot: 'EMENDA', x: 2.96, w: 4.37, cpc: 0.38 },
  { id: 'comissao', rot: 'COMISSÃO', x: 7.78, w: 18.2, cpc: 0.37 },
  { id: 'rp', rot: 'RP', x: 26.3, w: 3.12, cpc: 0.4 },
  { id: 'acao', rot: 'AÇÃO', x: 30.06, w: 10.0, cpc: 0.4 },
  { id: 'valor', rot: 'VALOR (R$)', x: 40.27, w: 7.57, algn: 'r', cpc: 0.4 },
]
const titulo = (s) => String(s || '').toLocaleLowerCase('pt-BR')
  .replace(/(^|[\s(/-])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('pt-BR'))
  .replace(/\b(De|Da|Do|Das|Dos|E|Em|Para|A|O)\b/g, (m) => m.toLowerCase())
  .replace(/^(\p{L})/u, (m) => m.toUpperCase())
const nomeComissao = (s) => titulo(String(s || '').replace(/^COM(ISS[ÃA]O)?\.?\s+(DE\s+)?/i, ''))
  .replace(/^Rel\b\.?/, 'Relações').replace(/\bExt\b\.?/g, 'Exteriores').replace(/\bDef\.\s*/g, 'Defesa ').replace(/\bAtiv\.\s*/g, 'Atividades ').replace(/\s+/g, ' ').trim()
const acaoCurta = (s) => {
  const t = String(s || '').trim()
  const m = t.match(/\s[-–]\s([^-–]+)$/)
  return m ? m[1].trim() : titulo(t)
}

export function slidesComissoes(d, com) {
  // Emendas de comissão com valor zero (sem montante indicado) ficam fora do
  // portfólio; o rodapé informa quantas foram omitidas.
  const todas = com.grupos.flatMap((g) => g.tabelas.flatMap((t) => t.linhas))
  const semValor = todas.filter((l) => !(l.valor > 0)).length
  com = {
    ...com,
    grupos: com.grupos.map((g) => ({
      ...g, tabelas: g.tabelas.map((t) => ({ ...t, linhas: t.linhas.filter((l) => l.valor > 0) })).filter((t) => t.linhas.length),
    })).filter((g) => g.tabelas.length),
  }
  if (!com.grupos.length) return []
  const linhasCom = com.grupos.flatMap((g) => g.tabelas.flatMap((t) => t.linhas.map((l) => ({
    emenda: l.emenda, valor: l.valor, rp: `RP${t.rp}`,
    comissao: nomeComissao(g.nome), casa: g.casa, acao: acaoCurta(l.acao),
  })))).sort((a, b) => (b.valor - a.valor) || String(a.emenda).localeCompare(String(b.emenda)))
  const total = linhasCom.reduce((s, l) => s + l.valor, 0)
  const nCom = com.grupos.length
  const n = linhasCom.length
  const casas = [...new Set(com.grupos.map((g) => g.casa).filter(Boolean))]
  const casasTxt = listaE(casas.map((c) => (c.startsWith('Senado') ? 'do Senado' : c.startsWith('Câmara') ? 'da Câmara' : 'do Congresso')))
  const div = divisoria({
    secao: 'IV', grande: 'baixo', titulo: 'Emendas de comissão',
    sub: `${extenso(n).replace(/^./, (m) => m.toUpperCase())} emenda${n === 1 ? '' : 's'} de ${extenso(nCom)} comiss${nCom === 1 ? 'ão' : 'ões'}` +
      `${casasTxt ? ` ${casasTxt}` : ''}, destinada${n === 1 ? '' : 's'} ao Exército.`,
  })
  const rows = linhasCom.map((l) => {
    const cel = {
      emenda: [{ t: l.emenda, sz: 1800, f: 'm', cor: C.cinza }],
      comissao: [{ t: l.comissao, sz: 1950, b: true }, ...(l.casa ? [{ t: ` · ${l.casa}`, sz: 1950, cor: C.cinza }] : [])],
      rp: [{ t: l.rp, sz: 1950, f: 'm' }],
      acao: [{ t: l.acao, sz: 1950 }],
      valor: [{ t: intBR(l.valor), sz: 1950, b: true, f: 'm' }],
    }
    const nl = Math.max(...COLS_COM.map((c) => linhas(cel[c.id].map((r) => r.t).join(''), c.w, c.cpc)))
    return { cel, n: nl, h: 1.65 + (nl - 1) * 0.91 }
  })
  // pagina as linhas
  const paginas = [[]]
  let y = 8.77
  for (const r of rows) {
    // reserva ~1,3 cm para a linha de total no fim da última página
    if (y + r.h > BASE - 1.3 && paginas[paginas.length - 1].length) { paginas.push([]); y = 8.77 }
    paginas[paginas.length - 1].push(r); y += r.h
  }
  const slides = paginas.map((pg, k) => {
    const partes = [
      texto({ x: 2.96, y: 2.24, w: 30, h: 0.93, runs: [{ t: 'IV · EMENDAS DE COMISSÃO', sz: 1800, f: 'm', spc: 216, cor: C.verde }] }),
      paginas.length > 1 ? texto({ x: 38.5, y: 2.24, w: 5.5, h: 0.93, algn: 'r', runs: [{ t: `${k + 1} / ${paginas.length}`, sz: 1800, f: 'm', cor: C.cinza }] }) : '',
      brasao(44.45, 0.95),
      texto({ x: 2.96, y: 4.23, w: 40, h: 2.11, runs: [{
        t: k === 0 ? `${n === 1 ? 'A emenda' : `As ${extenso(n)} emendas`}, por comissão` : 'Emendas de comissão (continuação)',
        sz: 5400, b: true, f: 'g' }] }),
      ...COLS_COM.map((c) => texto({ x: c.x, y: 7.19, w: c.w, h: 0.93, algn: c.algn || 'l',
        runs: [{ t: c.rot, sz: 1800, f: 'm', spc: 144, cor: C.cinza }] })),
      ret({ x: 2.96, y: 8.38, w: 44.87, h: 0.03, cor: C.linha }),
    ]
    let yy = 8.77
    for (const r of pg) {
      for (const c of COLS_COM) {
        partes.push(texto({ x: c.x, y: yy, w: c.w, h: 1.0 + (r.n - 1) * 0.91, algn: c.algn || 'l', lnSpc: 100.645, runs: r.cel[c.id] }))
      }
      partes.push(ret({ x: 2.96, y: yy + r.h - 0.39, w: 44.87, h: 0.03, cor: C.linha2 }))
      yy += r.h
    }
    if (k === paginas.length - 1) {
      partes.push(texto({ x: 20, y: yy + 0.3, w: 21.9, h: 1.06, algn: 'r', runs: [{ t: 'Total · emendas de comissão', sz: 2100, cor: C.cinza }] }))
      partes.push(texto({ x: 42.06, y: yy + 0.3, w: 5.77, h: 1.06, algn: 'r', runs: [{ t: intBR(total), sz: 2100, b: true, f: 'm', cor: C.verde }] }))
    }
    const nota = semValor ? ` · não inclui ${semValor} emenda${semValor === 1 ? '' : 's'} de comissão sem valor indicado` : ''
    partes.push(texto({ x: 2.96, y: 25.85, w: 44.87, h: 0.93, runs: [{ t: `Fonte: SIGA Brasil · extraído em ${d.dataDados}${nota}`, sz: 1800, cor: C.fonte }] }))
    return { cru: true, fundo: C.escuro, corpo: partes.join('') }
  })
  return [div, ...slides]
}

// ------------------------------------------------------------ montagem ---
function blocosDeEstados(grupos, bandeiras, cols) {
  return grupos.map((g) => ({
    uf: g.uf, nome: g.ufNome, bandeira: bandeiras[g.uf],
    tabelas: g.tabelas.map((t) => ({
      rp: t.rp,
      chip: t.rp === '7' ? 'Bancada · RP 7' : 'Individual · RP 6',
      total: t.total,
      rows: linhasDaTabela(t, cols),
    })),
  }))
}

function resumoGrupo(estados) {
  const linhasT = estados.flatMap((g) => g.tabelas.flatMap((t) => t.linhas))
  return {
    total: linhasT.reduce((s, l) => s + (l.valor || 0), 0),
    emendas: linhasT.length,
    // só Deputados e Senadores (as bancadas do RP 7 não contam como autor)
    autores: new Set(linhasT.filter((l) => l.autorCasa).map((l) => `${l.autorCasa}|${l.autorNome}`)).size,
    ufs: estados.map((g) => g.ufNome),
  }
}

// Seção III: divisória com o gráfico por C Mil A e as páginas por comando
// (e, se houver, as de outros órgãos). Usada aqui e no portfólio completo.
export async function slidesSecaoIII(carga) {
  const agg = carga.porEstado || { anos: [], grupos: [], outros: [] }
  const bandeiras = await bandeirasDe([
    ...agg.grupos.map((g) => g.uf),
    ...(agg.outros || []).flatMap((o) => o.grupos.map((g) => g.uf)),
  ])
  // C Mil A (na ordem do documento: a do agregador)
  const porCmila = []
  for (const g of agg.grupos) {
    const ult = porCmila[porCmila.length - 1]
    if (ult && ult.cmila === g.cmila) ult.estados.push(g)
    else porCmila.push({ cmila: g.cmila, cmilaNome: g.cmilaNome, estados: [g] })
  }
  const cmilas = porCmila.map((c) => {
    const r = resumoGrupo(c.estados)
    const soma = (rp) => c.estados.reduce((s, g) => s + g.tabelas.filter((t) => t.rp === rp).reduce((a, t) => a + t.total, 0), 0)
    return { ...c, ...r, rp6: soma('6'), rp7: soma('7') }
  })

  const slides = []
  if (cmilas.length) {
    const nEm = cmilas.reduce((s, c) => s + c.emendas, 0)
    const nUF = new Set(agg.grupos.map((g) => g.uf)).size
    slides.push(divisoria({
      secao: 'III', titulo: 'Portfólio por Comando Militar de Área',
      sub: `${intBR(nEm)} emenda${nEm === 1 ? '' : 's'} impositiva${nEm === 1 ? '' : 's'} (RP6 e RP7) em ${nUF} unidade${nUF === 1 ? '' : 's'} da Federação.`,
      extra: graficoCmila(cmilas),
    }))
    for (const c of cmilas) {
      slides.push(...paginasDoGrupo({
        sigla: c.cmila, nome: c.cmilaNome,
        sub: `${c.ufs.length} unidade${c.ufs.length === 1 ? '' : 's'} da Federação: ${c.ufs.join(', ')}`,
        total: c.total, emendas: c.emendas, autores: c.autores,
        blocos: blocosDeEstados(c.estados, bandeiras, COLS_CMILA),
      }, COLS_CMILA, 'III · PORTFÓLIO POR COMANDO MILITAR DE ÁREA', carga))
    }
  }

  // Outros órgãos no recorte (sem OM, objeto ou C Mil A): mesmas páginas
  // escuras, por estado, com EMENDA, AUTOR e VALOR.
  for (const o of agg.outros || []) {
    const r = resumoGrupo(o.grupos)
    slides.push(...paginasDoGrupo({
      sigla: o.orgaoNome === 'Ministério da Defesa' ? 'MD' : o.orgaoNome === 'Aeronáutica' ? 'FAB' : o.orgaoNome === 'Marinha' ? 'MB' : o.orgaoNome,
      nome: o.orgaoNome,
      sub: `${r.ufs.length} unidade${r.ufs.length === 1 ? '' : 's'} da Federação: ${r.ufs.join(', ')}`,
      total: r.total, emendas: r.emendas, autores: r.autores,
      blocos: blocosDeEstados(o.grupos, bandeiras, COLS_ORGAO),
    }, COLS_ORGAO, `EMENDAS IMPOSITIVAS · ${o.orgaoNome.toUpperCase()}`, carga))
  }

  return slides
}

export async function exportarPortfolioEmendas(d) {
  reiniciarIds()
  definirEscala(1)
  const agg = d.porEstado || { anos: [], grupos: [], outros: [] }
  const fotoBytes = await bytesDeUrl(fotoCongresso)
  const carga = {
    ...d,
    semCapa: true,
    tamanho: { w: W, h: H },
    fotoImagem: { rel: REL_FOTO, arquivo: 'congresso.jpg', bytes: fotoBytes },
    dataDados: d.dataDados || new Date().toLocaleDateString('pt-BR'),
  }
  const slides = [capa(carga), ...(await slidesSecaoIII(carga))]

  if (d.comissoes && d.comissoes.grupos.length) slides.push(...slidesComissoes(carga, d.comissoes))
  slides.push(contracapa(carga))
  return baixarPacote(carga, slides, 'portfolio emendas')
}
