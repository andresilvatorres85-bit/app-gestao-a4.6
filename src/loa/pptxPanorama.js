// ================================================ Panorama (Seção II) PPTX ===
// Exportação da subaba "Dashboard" do RESULTADO LEXOR no padrão do documento
// "Portfólio de Emendas PLOA — Seção II" da Assessoria Parlamentar: slide
// 16:9 de 33,867 × 19,05 cm, capa e contracapa com a foto do Congresso,
// sumário das seções, divisória da Seção II e os slides do "Panorama da
// captação" (valor total, composição por RP, impositivas, 10 maiores autores
// e partidos). Os dados desta subaba sempre compõem a Seção II.
//
// As primitivas de desenho (caixas de texto, retângulos, linhas, imagens) e a
// paleta vêm do portfólio da Seção III (pptxPortfolio.js).

import { baixarPacote, bytesDeUrl } from './pptx.js'
import { C, texto, ret, img, traco, degrade, curto, intBR, reiniciarIds, definirEscala } from './pptxPortfolio.js'
import fotoCongresso from './portfolio/congresso.jpg'

const W = 33.867
const H = 19.05
const REL_BRASAO = 'rId9'
const REL_FOTO = 'rIdFoto'
// Cores das fatias, na ordem do documento (maior → menor).
const PALETA = ['8FCBA2', '6F8C7A', 'E8D9A8', 'E3794F', 'B7C9A8', '5E7D6B', 'C9B27C', 'A35C3D']

const pct = (v, t) => (t > 0 ? `${((v / t) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : '—')
// "R$ 64,2 mi" (uma casa) — o número grande do slide de total
function curto1(v) {
  const a = Math.abs(v || 0)
  if (a >= 1e9) return `R$ ${(v / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} bi`
  if (a >= 1e6) return `R$ ${(v / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mi`
  if (a >= 1e3) return `R$ ${Math.round(v / 1e3).toLocaleString('pt-BR')} mil`
  return `R$ ${intBR(v)}`
}
const brl = (v) => `R$ ${(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const brasao = (x = 29.63, y = 0.64, lado = 2.26) => img({ rel: REL_BRASAO, x, y, w: lado, h: lado, nome: 'Brasão' })

function topo(rotulo = 'II · PANORAMA DA CAPTAÇÃO') {
  return texto({ x: 1.98, y: 1.51, w: 20, h: 0.58, runs: [{ t: rotulo, sz: 1200, f: 'm', spc: 145, cor: C.verde }] }) + brasao()
}
function rodape(t) {
  return texto({ x: 1.98, y: 17.27, w: 30.81, h: 0.58, runs: [{ t, sz: 1200, cor: C.fonte }] })
}
const escuro = (corpo, extra = {}) => ({ cru: true, fundo: C.escuro, corpo, ...extra })

// Cartão com o traço colorido em cima (composição por RP / impositivas).
function cartao({ x, y, w, cor, titulo, valor, nota }) {
  return [
    traco({ x, y, w: w - 0.14, cor, pt: 4 }),
    texto({ x, y: y + 0.49, w, h: 0.66, runs: [{ t: titulo, sz: 1400, b: true }] }),
    texto({ x, y: y + 1.23, w, h: 1.59, runs: [{ t: valor, sz: 3600, b: true, f: 'g' }] }),
    texto({ x, y: y + 2.75, w, h: 0.66, runs: [{ t: nota, sz: 1400, cor: C.cinza }] }),
  ].join('')
}
// Cartões lado a lado entre x = 1,98 e 31,89.
function cartoes(itens, y) {
  const n = Math.max(1, itens.length)
  const gap = 0.7
  const w = Math.min(7.09, (29.91 - gap * (n - 1)) / n)
  return itens.map((it, i) => cartao({ ...it, x: 1.98 + i * (w + gap), y, w })).join('')
}
// Barra empilhada horizontal (segmentos proporcionais).
function barra(segs, y, h = 2.12, x0 = 1.98, larg = 29.91) {
  const total = segs.reduce((s, g) => s + g.valor, 0) || 1
  let x = x0
  return segs.map((g) => {
    const w = (g.valor / total) * larg
    const out = { xml: w > 0 ? ret({ x, y, w: Math.max(0.05, w), h, cor: g.cor }) : '', x, w }
    x += w
    return out
  })
}

// ------------------------------------------------------------ slides ---
export function capa(d) {
  const k = d.capa
  return escuro([
    img({ rel: REL_FOTO, x: 0, y: 0, w: W, h: H, nome: 'Congresso Nacional', recorte: 7813 }),
    degrade(W, H),
    img({ rel: REL_BRASAO, x: 1.98, y: 1.55, w: 2.12, h: 2.12, nome: 'Brasão' }),
    texto({ x: 4.59, y: 1.98, w: 11.63, h: 1.34, paras: [
      { runs: [{ t: 'ASSESSORIA PARLAMENTAR', sz: 1200, f: 'm', spc: 145 }] },
      { runs: [{ t: 'GABINETE DO COMANDANTE DO EXÉRCITO', sz: 1200, f: 'm', spc: 145 }] },
    ] }),
    texto({ x: 1.98, y: 4.27, w: 18.17, h: 0.66,
      runs: [{ t: `PORTFÓLIO DE RESULTADOS · PLOA ${k.ano || ''}`.trim(), sz: 1400, f: 'm', spc: 195, cor: C.verde }] }),
    texto({ x: 1.98, y: 5.55, w: 18.17, h: 6.92, lnSpc: 80,
      runs: [{ t: 'Captação de emendas parlamentares', sz: 6600, b: true, f: 'g', spc: -130 }] }),
    traco({ x: 1.98, y: 13.2, w: 17.64, cor: C.verde }),
    texto({ x: 1.98, y: 13.79, w: 7.31, h: 1.43, runs: [{ t: curto(k.valor), sz: 3200, b: true, f: 'g', cor: C.verde }] }),
    texto({ x: 1.98, y: 15.14, w: 7.31, h: 0.62, runs: [{ t: 'indicados ao Exército', sz: 1300, cor: C.suave }] }),
    texto({ x: 9.29, y: 13.79, w: 2.9, h: 1.43, runs: [{ t: intBR(k.emendas), sz: 3200, b: true, f: 'g' }] }),
    texto({ x: 9.29, y: 15.14, w: 2.9, h: 0.62, runs: [{ t: 'emendas', sz: 1300, cor: C.suave }] }),
    texto({ x: 12.17, y: 13.79, w: 3.61, h: 1.43, runs: [{ t: intBR(k.parlamentares), sz: 3200, b: true, f: 'g' }] }),
    texto({ x: 12.17, y: 15.14, w: 3.61, h: 0.62, runs: [{ t: 'parlamentares', sz: 1300, cor: C.suave }] }),
    texto({ x: 1.98, y: 16.82, w: 30.81, h: 0.75,
      runs: [{ t: '“Cooperando com o Legislativo, fortalecendo o Brasil.”', sz: 1600, f: 'g', cor: C.suave }] }),
  ].join(''), { imagens: [d.fotoImagem] })
}

export function contracapa(d) {
  return escuro([
    img({ rel: REL_FOTO, x: 0, y: 0, w: W, h: H, nome: 'Congresso Nacional', recorte: 7813 }),
    ret({ x: 0, y: 0, w: W, h: H, cor: C.escuro, alpha: 82000, nome: 'Véu' }),
    img({ rel: REL_BRASAO, x: 14.55, y: 3.74, w: 3.53, h: 3.53, nome: 'Brasão' }),
    texto({ x: 2.69, y: 8.2, w: 28.49, h: 3.63, algn: 'ctr', lnSpc: 82, runs: [
      { t: '“Cooperando com o Legislativo, ', sz: 4800, b: true, f: 'g' },
      { t: 'fortalecendo o Brasil.', sz: 4800, b: true, f: 'g', cor: C.verde },
      { t: '”', sz: 4800, b: true, f: 'g' },
    ] }),
    texto({ x: 4.44, y: 12.52, w: 24.99, h: 0.62, algn: 'ctr',
      runs: [{ t: 'ASSESSORIA PARLAMENTAR DO GABINETE DO COMANDANTE DO EXÉRCITO', sz: 1300, f: 'm', spc: 155, cor: C.suave }] }),
  ].join(''), { imagens: [d.fotoImagem] })
}

// `destaque`: seção em evidência (traço verde); `subI`/`subIV`: textos das
// seções I e IV calculados a partir dos dados (portfólio completo).
export function sumario({ destaque = 'II', subI, subIV } = {}) {
  const secoes = [
    ['I', 'Resultado em perspectiva', subI || 'Comparação entre os anos eleitorais de 2019, 2023 e 2027.'],
    ['II', 'Panorama da captação', 'Totais, tipos de emenda, autores e partidos.'],
    ['III', 'Portfólio por Comando Militar de Área', 'Cada emenda impositiva, por OM, objeto e autor.'],
    ['IV', 'Emendas de comissão', subIV || 'Projetos estratégicos: SISFRON e Aviação do Exército.'],
  ]
  const partes = [
    texto({ x: 1.98, y: 1.51, w: 6, h: 0.58, runs: [{ t: 'SUMÁRIO', sz: 1200, f: 'm', spc: 145, cor: C.verde }] }),
    brasao(),
    texto({ x: 1.98, y: 2.85, w: 30.81, h: 1.86, runs: [{ t: 'O que este portfólio reúne', sz: 4400, b: true, f: 'g' }] }),
  ]
  secoes.forEach(([n, t, sub], i) => {
    const x = 1.98 + i * 7.655
    const longo = t.length > 24
    partes.push(traco({ x, y: 5.52, w: 6.95, cor: n === destaque ? C.verde : C.linha }))
    partes.push(texto({ x, y: 5.91, w: 7.09, h: 2.02, runs: [{ t: n, sz: 4800, b: true, f: 'g', cor: C.verde }] }))
    partes.push(texto({ x, y: 8.08, w: 7.09, h: longo ? 2.4 : 1.62, runs: [{ t, sz: 2000, b: true, f: 'g' }] }))
    partes.push(texto({ x, y: longo ? 10.76 : 9.98, w: 7.09, h: 1.35, runs: [{ t: sub, sz: 1300, cor: C.cinza }] }))
  })
  return escuro(partes.join(''))
}

function divisoria(ano) {
  return {
    cru: true, fundo: C.bege,
    corpo: [
      texto({ x: 1.98, y: 1.51, w: 6, h: 0.58, runs: [{ t: 'SEÇÃO II', sz: 1200, f: 'm', spc: 145, cor: C.verdeEsc }] }),
      brasao(),
      texto({ x: 1.98, y: 12.62, w: 3.6, h: 6.16, runs: [{ t: 'II', sz: 15000, b: true, f: 'g', cor: C.verdeEsc }] }),
      texto({ x: 6.04, y: 11.57, w: 19.98, h: 4.22, anchor: 'b', lnSpc: 86,
        runs: [{ t: `Panorama da captação${ano ? ` ${ano}` : ''}`, sz: 6000, b: true, f: 'g', spc: -120, cor: C.escuro }] }),
      texto({ x: 6.04, y: 16.1, w: 19.98, h: 1.75,
        runs: [{ t: `Indicação preliminar${ano ? ` ao PLOA ${ano}` : ''}: quanto foi indicado, por qual instrumento e por quem.`, sz: 1700, cor: C.txtBege }] }),
    ].join(''),
  }
}

function slideTotal(d) {
  const s = d.stats
  const bloco = (x, rot, valor, nota, destaque) => [
    traco({ x, y: 14.0, w: 9.5, cor: destaque ? C.verde : C.linha }),
    texto({ x, y: 14.51, w: 9.64, h: 0.58, runs: [{ t: rot, sz: 1200, f: 'm', spc: 120, cor: C.cinza }] }),
    texto({ x, y: 15.01, w: 9.64, h: 2.24, runs: [{ t: valor, sz: 5600, b: true, f: 'g', cor: destaque ? C.verde : C.claro }] }),
    texto({ x, y: 17.19, w: 9.64, h: 0.66, runs: [{ t: nota, sz: 1400, cor: C.suave }] }),
  ].join('')
  return escuro([
    topo(),
    texto({ x: 1.98, y: 3.53, w: 30.81, h: 0.66, runs: [{ t: 'VALOR TOTAL DE INDICAÇÃO PRELIMINAR', sz: 1400, f: 'm', spc: 140, cor: C.cinza }] }),
    texto({ x: 1.98, y: 3.87, w: 30.81, h: 6.16, runs: [{ t: curto1(s.valorTotal), sz: 15000, b: true, f: 'g', spc: -450, cor: C.verde }] }),
    texto({ x: 1.98, y: 9.85, w: 30.81, h: 0.75,
      runs: [{ t: `${brl(s.valorTotal)} · emendas individuais, de bancada e de comissão`, sz: 1600, cor: C.suave }] }),
    bloco(1.98, 'EMENDAS', intBR(s.qtdEmendas), 'emendas distintas no recorte'),
    bloco(12.18, 'PARLAMENTARES', intBR(s.qtdParlamentares), 'autores distintos das emendas'),
    bloco(22.39, 'IMPOSITIVAS', curto1(d.totalImpositivas), `RP6 + RP7 · ${pct(d.totalImpositivas, s.valorTotal)} do total`, true),
  ].join(''))
}

const NOME_RP = { 6: 'Individual', 7: 'Bancada', 2: 'Comissão', 3: 'Comissão', 8: 'Comissão', 9: 'Relator' }
function slideRP(d) {
  const itens = (d.porRP || []).filter((x) => x.valor > 0).sort((a, b) => b.valor - a.valor)
    .map((x, i) => ({ ...x, cor: PALETA[i % PALETA.length] }))
  const total = itens.reduce((s, x) => s + x.valor, 0)
  const maior = itens[0]
  const titulo = maior
    ? [{ t: `Emendas ${{ 6: 'individuais', 7: 'de bancada', 9: 'de relator' }[maior.rp] || 'de comissão'} concentram `, sz: 3600, b: true, f: 'g' },
        { t: `${pct(maior.valor, total)} do valor`, sz: 3600, b: true, f: 'g', cor: C.verde }]
    : [{ t: 'Composição por RP', sz: 3600, b: true, f: 'g' }]
  const segs = barra(itens, 6.27)
  const partes = [
    topo(),
    texto({ x: 1.98, y: 2.76, w: 31.89, h: 1.53, runs: titulo }),
    texto({ x: 1.98, y: 4.37, w: 30.81, h: 0.71,
      runs: [{ t: `Valor solicitado por identificador de resultado primário (RP) · total ${curto1(total)}`, sz: 1500, cor: C.cinza }] }),
    ...segs.map((s) => s.xml),
    // rótulo "RP6 · 60,9%" sob cada fatia que tem largura para ele
    ...itens.map((x, i) => (segs[i].w >= 2.6
      ? texto({ x: segs[i].x, y: 8.67, w: Math.max(segs[i].w, 2.8), h: 0.58, runs: [{ t: `RP${x.rp} · ${pct(x.valor, total)}`, sz: 1200, f: 'm', cor: C.cinza }] })
      : '')),
    cartoes(itens.slice(0, 4).map((x) => ({
      cor: x.cor, titulo: `RP${x.rp} · ${NOME_RP[x.rp] || 'Outros'}`, valor: curto1(x.valor), nota: `${pct(x.valor, total)} do total`,
    })), 10.38),
  ]
  if (d.avisoComissoes) {
    partes.push(texto({ x: 1.98, y: 15.2, w: 29.91, h: 1.6, paras: [{ runs: [{
      t: 'Os montantes nominais aprovados nas Comissões possuem caráter indicativo e não serão integralmente convertidos em ' +
        'dotação orçamentária da Força. Os valores passarão por corte e adequação técnica no âmbito do Relatório Setorial ' +
        'da Área Temática de Defesa.', sz: 1200, cor: C.suave }] }] }))
  }
  partes.push(rodape(`Fonte: SIGA Brasil · extraído em ${d.dataDados}`))
  return escuro(partes.join(''))
}

function slideImpositivas(d) {
  const itens = (d.impositivas || []).filter((x) => x.valor > 0)
  const rp6 = itens.filter((x) => x.chave.startsWith('rp6')).sort((a, b) => b.valor - a.valor)
  const rp7 = itens.filter((x) => x.chave.startsWith('rp7')).sort((a, b) => b.valor - a.valor)
  const ord = [...rp6, ...rp7].map((x, i) => ({ ...x, cor: PALETA[[0, 1, 3, 2, 4, 5, 6, 7][i % 8]] }))
  const total = ord.reduce((s, x) => s + x.valor, 0)
  const t6 = rp6.reduce((s, x) => s + x.valor, 0)
  const t7 = rp7.reduce((s, x) => s + x.valor, 0)
  const segs = barra(ord, 7.57)
  const nomeCard = (x) => (x.chave === 'rp6-dep' ? 'Deputados federais' : x.chave === 'rp6-sen' ? 'Senadores'
    : String(x.rotulo || '').replace(/^RP\d\s*·\s*/, ''))
  const partes = [
    topo(),
    texto({ x: 1.98, y: 2.76, w: 30.81, h: 1.53, runs: [
      { t: 'Emendas impositivas: ', sz: 3600, b: true, f: 'g' },
      { t: curto1(total).replace(/ mi$/, ' milhões').replace(/ bi$/, ' bilhões'), sz: 3600, b: true, f: 'g', cor: C.verde },
    ] }),
    texto({ x: 1.98, y: 4.37, w: 30.81, h: 0.71, runs: [{ t: 'RP6 por tipo de autor · RP7 por bancada estadual', sz: 1500, cor: C.cinza }] }),
  ]
  // marcadores RP6 / RP7 sobre a barra
  if (t6 > 0) {
    partes.push(traco({ x: 1.99, y: 6.27, h: 1.02, cor: C.verde }))
    partes.push(texto({ x: 2.22, y: 6.27, w: 20, h: 1.09, runs: [{ t: `RP6 · INDIVIDUAIS · ${curto1(t6).toUpperCase()}`, sz: 1200, f: 'm', spc: 95, cor: C.cinza }] }))
  }
  if (t7 > 0) {
    const x7 = 1.98 + (t6 / (total || 1)) * 29.91
    partes.push(traco({ x: x7 + 0.08, y: 6.27, h: 1.02, cor: 'E3794F' }))
    partes.push(texto({ x: Math.min(x7 + 0.31, 31.89 - 5.6), y: 6.27, w: 5.6, h: 1.09, runs: [{ t: `RP7 · ${curto1(t7).toUpperCase()}`, sz: 1200, f: 'm', spc: 95, cor: C.cinza }] }))
  }
  partes.push(...segs.map((s) => s.xml))
  partes.push(cartoes(ord.slice(0, 6).map((x) => ({
    cor: x.cor, titulo: nomeCard(x), valor: curto1(x.valor),
    nota: `${pct(x.valor, total)} · ${x.chave.startsWith('rp7') ? 'RP7' : 'RP6'}`,
  })), 11.03))
  if (ord.length > 6) {
    partes.push(texto({ x: 1.98, y: 15.0, w: 29.91, h: 0.6, runs: [{
      t: `+ ${ord.length - 6} outro(s): ${ord.slice(6).map((x) => `${nomeCard(x)} ${curto1(x.valor)}`).join(' · ')}`, sz: 1200, cor: C.cinza }] }))
  }
  partes.push(rodape(`Fonte: SIGA Brasil · extraído em ${d.dataDados}`))
  return escuro(partes.join(''))
}

function slideAutores(d) {
  const lista = (d.autores || []).slice(0, 10)
  const max = Math.max(1, ...lista.map((a) => a.valor))
  const passo = 1.025
  const partes = [
    topo(),
    texto({ x: 1.98, y: 2.76, w: 20, h: 1.53, runs: [{ t: `Os ${lista.length} maiores autores`, sz: 3600, b: true, f: 'g' }] }),
    ret({ x: 1.98, y: 4.45, w: 0.42, h: 0.42, cor: '8FCBA2' }),
    texto({ x: 2.61, y: 4.37, w: 2.2, h: 0.66, runs: [{ t: 'Câmara', sz: 1400, cor: C.cinza }] }),
    ret({ x: 4.88, y: 4.45, w: 0.42, h: 0.42, cor: 'E8D9A8' }),
    texto({ x: 5.52, y: 4.37, w: 2.2, h: 0.66, runs: [{ t: 'Senado', sz: 1400, cor: C.cinza }] }),
    texto({ x: 22.29, y: 2.86, w: 9.6, h: 1.53, algn: 'r', runs: [{ t: curto1(d.totalAutores), sz: 3600, b: true, f: 'g', cor: C.verde }] }),
    texto({ x: 22.36, y: 4.37, w: 9.53, h: 0.66, algn: 'r',
      runs: [{ t: `${(d.pctAutoresRP6 || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% do RP6 total`, sz: 1400, cor: C.suave }] }),
  ]
  lista.forEach((a, i) => {
    const y = 5.81 + i * passo
    partes.push(texto({ x: 1.98, y: y + 0.07, w: 9.6, h: 0.71, runs: [
      { t: `${a.nome} `, sz: 1500, b: true },
      ...(a.uf && a.uf !== 'NA' ? [{ t: `· ${a.uf}`, sz: 1500, cor: C.cinza }] : []),
    ] }))
    partes.push(ret({ x: 11.71, y, w: Math.max(0.1, (a.valor / max) * 16.44), h: 0.78, cor: a.sigla === 'Sen' ? 'E8D9A8' : '8FCBA2' }))
    partes.push(texto({ x: 28.0, y: y + 0.05, w: 3.89, h: 0.75, algn: 'r', runs: [{ t: curto(a.valor), sz: 1600, b: true, f: 'g' }] }))
  })
  partes.push(rodape(`Fonte: SIGA Brasil · deputados federais e senadores, por valor total de RP6 · extraído em ${d.dataDados}`))
  return escuro(partes.join(''))
}

function slidePartidos(d) {
  const lista = d.partidos || []
  const max = Math.max(1, ...lista.map((p) => p.valor))
  const passo = Math.min(0.78, 10.6 / Math.max(1, lista.length))
  const sz = passo < 0.6 ? 1100 : 1400
  const partes = [
    topo(),
    texto({ x: 1.98, y: 2.76, w: 20, h: 1.53, runs: [
      { t: 'Apoio de ', sz: 3600, b: true, f: 'g' },
      { t: `${lista.length} partido${lista.length === 1 ? '' : 's'}`, sz: 3600, b: true, f: 'g', cor: C.verde },
    ] }),
    texto({ x: 1.98, y: 4.37, w: 18, h: 0.66, runs: [{ t: 'Emendas individuais por partido do autor', sz: 1400, cor: C.cinza }] }),
    texto({ x: 22.61, y: 2.86, w: 9.28, h: 1.53, algn: 'r', runs: [{ t: curto1(d.totalPartidos), sz: 3600, b: true, f: 'g', cor: C.verde }] }),
    texto({ x: 22.64, y: 4.37, w: 9.25, h: 0.66, algn: 'r', runs: [{ t: 'total das emendas com partido', sz: 1400, cor: C.suave }] }),
  ]
  lista.forEach((p, i) => {
    const y = 5.69 + i * passo
    partes.push(texto({ x: 1.98, y, w: 5.75, h: Math.max(0.5, passo), runs: [{ t: p.partido, sz, b: true, f: 'm' }] }))
    partes.push(ret({ x: 7.83, y: y - 0.02, w: Math.max(0.1, (p.valor / max) * 20.32), h: passo * 0.82, cor: i === 0 ? '8FCBA2' : '6F8C7A' }))
    partes.push(texto({ x: 28.0, y: y - 0.02, w: 3.89, h: Math.max(0.5, passo), algn: 'r', runs: [{ t: curto(p.valor), sz: sz + 100, b: true, f: 'g' }] }))
  })
  partes.push(rodape(`Fonte: SIGA Brasil · exclui comissões e bancadas (sem partido) · extraído em ${d.dataDados}`))
  return escuro(partes.join(''))
}

// ------------------------------------------------------------ exportação ---
const SLIDE_DO_PAINEL = { rp: slideRP, impositivas: slideImpositivas, autores: slideAutores, partidos: slidePartidos }

export async function prepararCarga(d) {
  return {
    ...d,
    semCapa: true,
    tamanho: { w: W, h: H },
    fotoImagem: { rel: REL_FOTO, arquivo: 'congresso.jpg', bytes: await bytesDeUrl(fotoCongresso) },
    dataDados: d.dataDados || new Date().toLocaleDateString('pt-BR'),
  }
}

// Slides da Seção II (divisória + panorama).
export function slidesSecaoII(carga) {
  return [divisoria(carga.capa?.ano), slideTotal(carga), slideRP(carga), slideImpositivas(carga), slideAutores(carga), slidePartidos(carga)]
}

// Apresentação da Seção II: capa, sumário, divisória, panorama e contracapa.
export async function exportarPanorama(d) {
  reiniciarIds()
  definirEscala(1)
  const carga = await prepararCarga(d)
  const slides = [
    capa(carga), sumario(), divisoria(carga.capa?.ano),
    slideTotal(carga), slideRP(carga), slideImpositivas(carga), slideAutores(carga), slidePartidos(carga),
    contracapa(carga),
  ]
  return baixarPacote(carga, slides, 'portfolio panorama da captacao')
}

// Um gráfico do Dashboard → o slide correspondente do panorama (sem capa).
// Devolve false quando o painel não tem slide no panorama (ex.: C Mil A).
export async function exportarSlidePanorama(d, id) {
  const fn = SLIDE_DO_PAINEL[id]
  if (!fn) return false
  reiniciarIds()
  definirEscala(1)
  const carga = await prepararCarga(d)
  await baixarPacote(carga, [fn(carga)], `panorama ${id}`)
  return true
}
