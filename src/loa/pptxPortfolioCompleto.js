// ================================================== portfólio completo ===
// Botão "Portfólio" do RESULTADO LEXOR: o "Portfólio de Emendas PLOA" da
// Assessoria Parlamentar inteiro, no padrão do documento de referência
// (slide 33,867 × 19,05 cm):
//   capa · sumário
//   I   Resultado em perspectiva — os anos de PLOA elaborados em ano de
//       eleição geral (…, 2019, 2023, 2027) comparados entre si;
//   II  Panorama da captação — os dados do Dashboard (pptxPanorama.js);
//   III Portfólio por Comando Militar de Área — os dados de Emendas
//       (pptxPortfolio.js, desenhado a 2/3 da escala original);
//   IV  Emendas de comissão — projetos estratégicos e a tabela por comissão;
//   contracapa.

import { baixarPacote } from './pptx.js'
import { C, texto, ret, traco, curto, intBR, reiniciarIds, definirEscala, slidesSecaoIII, slidesComissoes } from './pptxPortfolio.js'
import { capa, contracapa, sumario, slidesSecaoII, prepararCarga } from './pptxPanorama.js'
import { qtdParlamentaresDe } from './dados.js'

const PAINEL = '26342B'
const LARANJA = 'E3794F'
const LARANJA_ESC = 'C9573A'
const CINZA_BARRA = '6F8C7A'
const brasao = () => `<p:pic><p:nvPicPr><p:cNvPr id="9500" name="Brasão" descr="Brasão"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId9"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${Math.round(29.63 * 360000)}" y="${Math.round(0.64 * 360000)}"/><a:ext cx="${Math.round(2.26 * 360000)}" cy="${Math.round(2.26 * 360000)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`

// ------------------------------------------------------------ números ---
const dec = (v, n = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: n, maximumFractionDigits: n })
const mi1 = (v) => dec((v || 0) / 1e6, 1)
const pctInt = (v) => `${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v))}%`
// "quase 4 vezes", "3 vezes", "2,4 vezes"
function vezes(r) {
  const frac = r - Math.floor(r)
  if (frac >= 0.6) return `quase ${Math.ceil(r)} vezes`
  if (frac <= 0.15) return `${Math.floor(r)} vezes`
  return `${dec(r, 1)} vezes`
}
const listaE = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`)

// ---------------------------------------------------- Seção I (cálculos) ---
// Anos de PLOA elaborados em ano de eleição geral: 2019, 2023, 2027… (≡ 3 mod 4).
function anosEleitorais(anosBase, atual) {
  const ultimo = [...anosBase].filter((a) => a <= atual && a % 4 === 3).sort((a, b) => b - a)[0]
  if (!ultimo) return []
  return [ultimo - 8, ultimo - 4, ultimo].filter((a) => anosBase.includes(a))
}

function metricasAno(ex, defesa, ano) {
  const doAno = ex.filter((r) => Number(r.ano) === ano)
  const rp6 = doAno.filter((r) => String(r.rp) === '6')
  const v6 = rp6.reduce((s, r) => s + (r.valor || 0), 0)
  const imp = (lista) => lista.filter((r) => Number(r.ano) === ano && (String(r.rp) === '6' || String(r.rp) === '7'))
    .reduce((s, r) => s + (r.valor || 0), 0)
  const impDef = imp(defesa)
  return {
    ano,
    rp6: v6,
    parlamentares: qtdParlamentaresDe(rp6),
    // média por linha de emenda individual (como no documento de referência)
    media: rp6.length ? v6 / rp6.length : 0,
    parteDefesa: impDef ? (imp(ex) / impDef) * 100 : 0,
  }
}

// ----------------------------------------------------- Seção I (slides) ---
const escuro = (corpo) => ({ cru: true, fundo: C.escuro, corpo })
const topo = (rot) => texto({ x: 1.98, y: 1.51, w: 20, h: 0.58, runs: [{ t: rot, sz: 1200, f: 'm', spc: 145, cor: C.verde }] }) + brasao()
const titulo = (a, b, y = 2.76, h = 1.53) => texto({ x: 1.98, y, w: 30.81, h, runs: [
  { t: a, sz: 3600, b: true, f: 'g' }, { t: b, sz: 3600, b: true, f: 'g', cor: C.verde },
] })
const fonte = (t) => texto({ x: 1.98, y: 17.27, w: 30.81, h: 0.58, runs: [{ t, sz: 1200, cor: C.fonte }] })

// Colunas verticais simples (últimas em verde) dentro de um painel.
function colunas({ itens, x0, base, larg, passo, hMax, rotulo, szV = 2000, szUlt = 2200, szAno = 1500 }) {
  const max = Math.max(1, ...itens.map((i) => i.v))
  return itens.map((it, i) => {
    const ult = i === itens.length - 1
    const h = Math.max(0.15, (it.v / max) * hMax)
    const x = x0 + i * passo
    return [
      texto({ x: x - 0.4, y: base - h - (ult ? 1.15 : 1.05), w: larg + 0.8, h: 1.0, algn: 'ctr',
        runs: [{ t: rotulo(it), sz: ult ? szUlt : szV, b: ult || szV >= 2800, f: 'g', cor: ult ? C.verde : C.suave }] }),
      ret({ x, y: base - h, w: larg, h, cor: ult ? C.verde : CINZA_BARRA }),
      texto({ x: x - 0.1, y: base + 0.25, w: larg + 0.2, h: 0.71, algn: 'ctr',
        runs: [{ t: String(it.ano), sz: szAno, b: true, cor: ult ? C.verde : C.claro }] }),
    ].join('')
  }).join('')
}

function divisoriaI(series) {
  const atual = series[series.length - 1]
  const recorde = series.length > 1 && series.every((s) => s.rp6 <= atual.rp6)
  const sub = recorde
    ? 'Em ano de eleição geral, o Exército alcançou a maior captação de emendas individuais da série recente.'
    : `Os anos de eleição geral comparados: ${listaE(series.map((s) => String(s.ano)))}.`
  return {
    cru: true, fundo: C.bege,
    corpo: [
      texto({ x: 1.98, y: 1.51, w: 6, h: 0.58, runs: [{ t: 'SEÇÃO I', sz: 1200, f: 'm', spc: 145, cor: C.verdeEsc }] }),
      brasao(),
      texto({ x: 1.98, y: 12.62, w: 2.2, h: 6.16, runs: [{ t: 'I', sz: 15000, b: true, f: 'g', cor: C.verdeEsc }] }),
      texto({ x: 4.64, y: 11.57, w: 19.98, h: 4.22, anchor: 'b', lnSpc: 86,
        runs: [{ t: 'Resultado em perspectiva', sz: 6000, b: true, f: 'g', spc: -120, cor: C.escuro }] }),
      texto({ x: 4.64, y: 16.1, w: 19.98, h: 1.75, runs: [{ t: sub, sz: 1700, cor: C.txtBege }] }),
    ].join(''),
  }
}

function slideMelhorResultado(series) {
  const atual = series[series.length - 1]
  const ant = series[series.length - 2]
  const prim = series[0]
  const melhor = series.every((s) => s.rp6 <= atual.rp6)
  const partes = [
    topo('I · RESULTADO EM PERSPECTIVA'),
    titulo('Entre os anos eleitorais, ', melhor ? 'o melhor resultado do Exército' : `o resultado de ${atual.ano}`, 2.89, 2.74),
    texto({ x: 1.98, y: 5.7, w: 30.81, h: 0.71,
      runs: [{ t: `PLOA com emendas apresentadas em ano de eleição geral: ${listaE(series.map((s) => String(s.ano)))}`, sz: 1500, cor: C.cinza }] }),
    ret({ x: 1.98, y: 6.97, w: 15.88, h: 10.07, cor: PAINEL }),
    texto({ x: 2.96, y: 7.68, w: 14.32, h: 0.58, runs: [{ t: 'RP6 AO EXÉRCITO · R$ MILHÕES', sz: 1200, f: 'm', spc: 120, cor: C.cinza }] }),
    traco({ x: 2.96, y: 15.12, w: 13.9, cor: C.linha }),
    colunas({ itens: series.map((s) => ({ ano: s.ano, v: s.rp6 })), x0: 3.69, base: 15.1, larg: 3.17, passo: 4.635, hMax: 5.29,
      rotulo: (i) => mi1(i.v) }),
  ]
  if (ant && ant.rp6 > 0) {
    partes.push(texto({ x: 19.54, y: 8.43, w: 12.72, h: 4.53,
      runs: [{ t: pctInt(((atual.rp6 - ant.rp6) / ant.rp6) * 100), sz: 11000, b: true, f: 'g', spc: -330, cor: C.verde }] }))
    partes.push(texto({ x: 19.54, y: 12.87, w: 12.72, h: 0.83, runs: [{ t: 'no RP6 sobre o ano eleitoral anterior', sz: 1800 }] }))
  }
  if (prim && prim !== atual && prim.rp6 > 0) {
    partes.push(texto({ x: 19.54, y: 13.99, w: 12.72, h: 1.09,
      runs: [{ t: `${dec(atual.rp6 / prim.rp6, 1)} vezes o valor de ${prim.ano}`, sz: 2400, b: true }] }))
  }
  partes.push(fonte('Fonte: SIGA Brasil'))
  return escuro(partes.join(''))
}

function slideApoiadores(series) {
  const atual = series[series.length - 1]
  const ant = series[series.length - 2]
  const maisApoio = !ant || atual.parlamentares >= ant.parlamentares
  const maiorFatia = !ant || atual.parteDefesa >= ant.parteDefesa
  const partes = [
    topo('I · RESULTADO EM PERSPECTIVA'),
    titulo(maisApoio ? 'Mais apoiadores e ' : 'Apoio parlamentar e ', maiorFatia ? 'uma fatia maior da Defesa' : 'a fatia da Defesa'),
    ret({ x: 1.98, y: 4.72, w: 14.61, h: 11.99, cor: PAINEL }),
    texto({ x: 2.96, y: 5.36, w: 13.01, h: 1.57, runs: [{ t: 'Quantos parlamentares enviaram emendas ao Exército?', sz: 1700, b: true }] }),
    traco({ x: 2.96, y: 13.34, w: 12.63, cor: C.linha }),
    colunas({ itens: series.map((s) => ({ ano: s.ano, v: s.parlamentares })), x0: 3.75, base: 13.32, larg: 2.65, passo: 4.205, hMax: 4.37,
      rotulo: (i) => intBR(i.v), szV: 2800, szUlt: 3200, szAno: 1400 }),
    texto({ x: 2.96, y: 14.69, w: 13.01, h: 1.45, runs: maisApoio
      ? [{ t: 'A cada eleição, ', sz: 1400, cor: C.suave }, { t: 'mais deputados e senadores', sz: 1400, b: true }, { t: ' escolhem apoiar o Exército.', sz: 1400, cor: C.suave }]
      : [{ t: `Em ${atual.ano}, ${intBR(atual.parlamentares)} deputados e senadores apoiaram o Exército.`, sz: 1400, cor: C.suave }] }),
    ret({ x: 17.29, y: 4.72, w: 14.61, h: 11.99, cor: PAINEL }),
    texto({ x: 18.27, y: 5.36, w: 13.01, h: 1.57, runs: [{ t: 'De cada R$ 100 em emendas para a Defesa, quanto foi para o Exército?', sz: 1700, b: true }] }),
  ]
  series.forEach((s, i) => {
    const y = 8.44 + i * 1.765
    const ult = i === series.length - 1
    partes.push(texto({ x: 18.27, y: y + 0.25, w: 2.1, h: 0.71, runs: [{ t: String(s.ano), sz: 1500, b: ult, cor: ult ? C.verde : C.suave }] }))
    partes.push(ret({ x: 20.46, y, w: 7.37, h: 1.13, cor: C.linha2 }))
    partes.push(ret({ x: 20.46, y, w: Math.max(0.08, (s.parteDefesa / 100) * 7.37), h: 1.13, cor: ult ? C.verde : CINZA_BARRA }))
    partes.push(texto({ x: 28.26, y: y + (ult ? 0.02 : 0.1), w: 3.3, h: 1.17,
      runs: [{ t: `R$ ${Math.round(s.parteDefesa)}`, sz: ult ? 2600 : 2200, b: true, f: 'g', cor: ult ? C.verde : C.suave }] }))
  })
  if (ant && ant.parteDefesa > 0) {
    const r = atual.parteDefesa / ant.parteDefesa
    partes.push(texto({ x: 18.27, y: 14.69, w: 13.01, h: 1.45, runs: r >= 1.1
      ? [{ t: `Em ${atual.ano}, a parte do Exército foi `, sz: 1400, cor: C.suave }, { t: `${vezes(r)} maior`, sz: 1400, b: true }, { t: ' que na eleição anterior.', sz: 1400, cor: C.suave }]
      : [{ t: `Em ${atual.ano}, a parte do Exército foi de R$ ${Math.round(atual.parteDefesa)} a cada R$ 100.`, sz: 1400, cor: C.suave }] }))
  }
  partes.push(fonte('Fonte: SIGA Brasil · emendas impositivas individuais e de bancada (RP6 e RP7)'))
  return escuro(partes.join(''))
}

function slidePerda(series, valorDoAno) {
  // perda no ano eleitoral em relação ao ano anterior (eleição de ano−1)
  const quedas = series.slice(-2).map((s) => {
    const antes = valorDoAno(s.ano - 1)
    return antes > 0 ? { eleicao: s.ano - 1, v: ((s.rp6 - antes) / antes) * 100 } : null
  }).filter(Boolean)
  const atual = series[series.length - 1]
  const prim = series[0]
  const q1 = quedas[quedas.length - 1]
  const q0 = quedas.length > 1 ? quedas[0] : null
  const perdaMenor = q1 && q0 && Math.abs(q1.v) < Math.abs(q0.v)
  const vale = prim && prim !== atual && atual.media > prim.media
  const partes = [
    topo('I · RESULTADO EM PERSPECTIVA'),
    titulo(q0 ? (perdaMenor ? 'A perda foi menor e ' : 'A perda foi maior, e ') : 'Perdas na eleição e ', vale ? 'cada emenda vale mais' : 'o valor médio por emenda'),
    ret({ x: 1.98, y: 5.0, w: 14.61, h: 11.71, cor: PAINEL }),
    texto({ x: 2.96, y: 5.78, w: 13.01, h: 1.57, runs: [{ t: 'Quanto o Exército perdeu em relação ao ano anterior à eleição?', sz: 1700, b: true }] }),
  ]
  const maxQ = Math.max(1, ...quedas.map((q) => Math.abs(q.v)))
  quedas.forEach((q, i) => {
    const y = 7.98 + i * 3.25
    const ult = i === quedas.length - 1
    const w = Math.max(0.2, (Math.abs(q.v) / maxQ) * 9.35)
    const perdeu = q.v < 0
    partes.push(texto({ x: 2.96, y, w: 13.01, h: 0.66, runs: [{ t: `Eleição de ${q.eleicao}`, sz: 1400, b: ult, cor: ult ? C.verde : C.suave }] }))
    partes.push(ret({ x: 2.96, y: y + 0.84, w, h: 1.13, cor: perdeu ? (ult ? LARANJA : LARANJA_ESC) : C.verde }))
    partes.push(texto({ x: 2.96 + w + 0.4, y: y + 0.81, w: 3.2, h: 1.26, runs: [{ t: pctInt(q.v), sz: 2800, b: true, f: 'g', cor: perdeu ? LARANJA : C.verde }] }))
    partes.push(texto({ x: 2.96, y: y + 2.2, w: 13.01, h: 0.62, runs: [{
      t: perdeu ? `deixou de receber R$ ${Math.round(Math.abs(q.v))} de cada R$ 100` : `recebeu R$ ${Math.round(q.v)} a mais a cada R$ 100`,
      sz: 1300, cor: C.cinza }] }))
  })
  if (q1 && q0 && q0.v < 0) {
    const r = Math.abs(q1.v) / Math.abs(q0.v)
    const txt = r < 0.5 ? 'menos da metade' : r < 1 ? 'menor' : 'maior'
    partes.push(texto({ x: 2.96, y: 15.24, w: 13.62, h: 0.76, runs: [
      { t: 'Nesta eleição, a perda foi ', sz: 1400, cor: C.suave }, { t: txt, sz: 1400, b: true }, { t: r < 1 ? (r < 0.5 ? ' da anterior.' : ' que a anterior.') : ' que a anterior.', sz: 1400, cor: C.suave },
    ] }))
  }
  partes.push(ret({ x: 17.29, y: 5.0, w: 14.61, h: 11.71, cor: PAINEL }))
  partes.push(texto({ x: 18.27, y: 5.78, w: 13.01, h: 1.57, runs: [{ t: 'Quanto vale, em média, cada emenda individual para o Exército?', sz: 1700, b: true }] }))
  partes.push(traco({ x: 18.27, y: 13.89, w: 12.63, cor: C.linha }))
  partes.push(colunas({ itens: series.map((s) => ({ ano: s.ano, v: s.media })), x0: 19.06, base: 13.87, larg: 2.65, passo: 4.21, hMax: 5.12,
    rotulo: (i) => curto(i.v).replace(/^R\$ /, 'R$ '), szAno: 1400 }))
  if (vale) {
    partes.push(texto({ x: 18.27, y: 15.24, w: 13.62, h: 0.76, runs: [
      { t: `Cada emenda de ${atual.ano} vale `, sz: 1400, cor: C.suave }, { t: vezes(atual.media / prim.media), sz: 1400, b: true },
      { t: ` uma de ${prim.ano}.`, sz: 1400, cor: C.suave },
    ] }))
  }
  partes.push(fonte('Fonte: SIGA Brasil · emendas individuais (RP6)'))
  return escuro(partes.join(''))
}

function seta(x, y, w, h) {
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="9600" name="Seta"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm><a:off x="${Math.round(x * 360000)}" y="${Math.round(y * 360000)}"/><a:ext cx="${Math.round(w * 360000)}" cy="${Math.round(h * 360000)}"/></a:xfrm>` +
    `<a:prstGeom prst="rightArrow"><a:avLst><a:gd name="adj1" fmla="val 30000"/><a:gd name="adj2" fmla="val 60000"/></a:avLst></a:prstGeom>` +
    `<a:solidFill><a:srgbClr val="${C.verde}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr>` +
    '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="pt-BR"/></a:p></p:txBody></p:sp>'
  )
}

function slideOQueEsperar(series, parlDoAno) {
  const atual = series[series.length - 1]
  const ant = series[series.length - 2]
  if (!ant) return null
  const depois = parlDoAno(ant.ano + 1)
  if (!depois) return null
  const variacao = ant.parlamentares ? ((depois - ant.parlamentares) / ant.parlamentares) * 100 : 0
  const cresceu = variacao > 0
  return escuro([
    topo('I · O QUE ESPERAR'),
    titulo('Depois da eleição, ', cresceu ? 'o apoio volta a crescer' : 'o apoio se renova'),
    texto({ x: 1.98, y: 4.51, w: 27.25, h: 1.71, runs: [{
      t: `Quando os novos parlamentares tomaram posse após a eleição de ${ant.ano - 1}, o número de apoiadores do Exército ` +
        `${cresceu ? `subiu ${variacao >= 40 ? 'quase pela metade' : `${Math.round(variacao)}%`}` : `variou ${pctInt(variacao)}`} em um ano.`,
      sz: 1600, cor: C.suave }] }),
    ret({ x: 1.98, y: 7.27, w: 12.7, h: 7.27, cor: PAINEL }),
    texto({ x: 2.66, y: 8.12, w: 11.34, h: 0.71, algn: 'ctr', runs: [{ t: `${ant.ano} · ano eleitoral`, sz: 1500, cor: C.suave }] }),
    texto({ x: 2.66, y: 8.68, w: 11.34, h: 4.53, algn: 'ctr', runs: [{ t: intBR(ant.parlamentares), sz: 11000, b: true, f: 'g', cor: C.suave }] }),
    texto({ x: 2.66, y: 13.06, w: 11.34, h: 0.71, algn: 'ctr', runs: [{ t: 'parlamentares', sz: 1500, cor: C.suave }] }),
    seta(15.52, 10.27, 2.82, 1.27),
    ret({ x: 19.19, y: 7.27, w: 12.7, h: 7.27, cor: C.verdeEsc }),
    texto({ x: 19.87, y: 8.12, w: 11.34, h: 0.71, algn: 'ctr', runs: [{ t: `${ant.ano + 1} · nova legislatura`, sz: 1500, b: true }] }),
    texto({ x: 19.87, y: 8.68, w: 11.34, h: 4.53, algn: 'ctr', runs: [{ t: intBR(depois), sz: 11000, b: true, f: 'g', cor: C.verde }] }),
    texto({ x: 19.87, y: 13.06, w: 11.34, h: 0.71, algn: 'ctr', runs: [{ t: `parlamentares (${pctInt(variacao)})`, sz: 1500 }] }),
    texto({ x: 1.98, y: 15.53, w: 30.81, h: 0.83, algn: 'ctr', runs: [
      { t: 'Hoje: ', sz: 1800, cor: C.suave }, { t: `${intBR(atual.parlamentares)} apoiadores`, sz: 1800, b: true },
      { t: ` em ${atual.ano}. `, sz: 1800, cor: C.suave },
      ...(cresceu ? [{ t: `A expectativa é repetir essa recuperação em ${atual.ano + 1}.`, sz: 1800, b: true, cor: C.verde }] : []),
    ] }),
    fonte('Fonte: SIGA Brasil · parlamentares com emendas individuais (RP6) ao Exército'),
  ].join(''))
}

// --------------------------------------------- Seção IV — projetos ---
const SIGLAS_COM = [
  [/RELA[ÇC][ÕO]ES EXT.*DEF/i, { 'Senado Federal': 'CRE', 'Câmara dos Deputados': 'CREDN' }],
  [/SEGURAN[ÇC]A P[ÚU]BLICA E COMBATE/i, { '*': 'CSPCCO' }],
  [/SEGURAN[ÇC]A P[ÚU]BLICA/i, { 'Senado Federal': 'CSP', 'Câmara dos Deputados': 'CSPCCO' }],
  [/INTELIG[ÊE]NCIA/i, { '*': 'CCAI' }],
  [/DIREITOS HUMANOS/i, { 'Senado Federal': 'CDH', 'Câmara dos Deputados': 'CDHMIR' }],
]
function siglaComissao(nome, casa) {
  for (const [re, m] of SIGLAS_COM) if (re.test(nome)) return m[casa] || m['*'] || Object.values(m)[0]
  const pal = String(nome).replace(/^COM(ISS[ÃA]O)?\.?\s+/i, '').split(/\s+/).filter((w) => w.length > 2)
  return 'C' + pal.map((w) => w[0].toUpperCase()).join('').slice(0, 5)
}
const casaCurta = (c) => (/^Senado/.test(c) ? 'Senado Federal' : /^Câmara/.test(c) ? 'Câmara dos Deputados' : /^Congresso/.test(c) ? 'Congresso Nacional' : c)
const titulo1 = (s) => {
  const t = String(s || '').toLocaleLowerCase('pt-BR')
  return t.replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('pt-BR'))
    .replace(/\s(De|Da|Do|Das|Dos|E|Em|Para|A|O)\b/g, (m) => m.toLowerCase())
}
// Projeto = ação orçamentária. "IMPLANTAÇÃO DO SISTEMA … - SISFRON" →
// sigla "SISFRON" e nome "Sistema … de Fronteiras".
function projetoDaAcao(acao) {
  const t = String(acao || '').trim()
  const m = t.match(/^(.*?)\s[-–]\s([^-–]+)$/)
  const longo = (m ? m[1] : t).replace(/^(IMPLANTA[ÇC][ÃA]O|AQUISI[ÇC][ÃA]O|IMPLEMENTA[ÇC][ÃA]O|MANUTEN[ÇC][ÃA]O)\s+(D[OAE]S?\s+)?/i, '')
  const comuns = /^(SISTEMAS?|PROGRAMA|PROJETO|EX[ÉE]RCITO|NACIONAL|PARA)$/i
  const sigla = m ? m[2].trim().toUpperCase()
    : longo.split(/\s+/).filter((w) => w.length > 3 && !comuns.test(w)).slice(0, 2).join(' ').toUpperCase()
  return { sigla, nome: titulo1(longo).replace(/^./, (c) => c.toUpperCase()) }
}

function slideProjetos(carga, com) {
  const linhas = com.grupos.flatMap((g) => g.tabelas.flatMap((t) => t.linhas.filter((l) => l.valor > 0).map((l) => ({
    ...l, rp: `RP${t.rp}`, casa: casaCurta(g.casa), sigla: siglaComissao(g.nome, casaCurta(g.casa)),
  }))))
  if (!linhas.length) return null
  const mapa = new Map()
  for (const l of linhas) {
    const p = projetoDaAcao(l.acao)
    if (!mapa.has(p.sigla)) mapa.set(p.sigla, { ...p, valor: 0, itens: [] })
    const o = mapa.get(p.sigla)
    o.valor += l.valor
    o.itens.push(l)
  }
  const projetos = [...mapa.values()].sort((a, b) => b.valor - a.valor)
  const total = projetos.reduce((s, p) => s + p.valor, 0)
  const cores = [C.verde, 'E8D9A8', CINZA_BARRA, LARANJA]
  const extenso = ['', 'um projeto estratégico', 'dois projetos estratégicos', 'três projetos estratégicos', 'quatro projetos estratégicos']
  const partes = [
    topo('IV · EMENDAS DE COMISSÃO'),
    titulo(`${curto(total).replace(/,(\d)\d mi$/, ',$1 mi')} para `, extenso[projetos.length] || `${projetos.length} projetos estratégicos`),
    texto({ x: 1.98, y: 4.37, w: 30.81, h: 0.71, runs: [{
      t: `Emendas de comissão (${[...new Set(linhas.map((l) => l.rp))].sort().join(' e ')}) destinadas ao Exército`, sz: 1500, cor: C.cinza }] }),
  ]
  // barra de participação
  let x = 1.98
  projetos.forEach((p, i) => {
    const w = (p.valor / total) * 29.91
    partes.push(ret({ x, y: 5.71, w: Math.max(0.05, w - 0.08), h: 0.85, cor: cores[i % cores.length] }))
    x += w
  })
  // cartões (até 3): o maior mais largo
  const mostrados = projetos.slice(0, 3)
  const n = mostrados.length
  const gap = 0.84
  const larguras = n === 1 ? [29.91] : n === 2 ? [17.89, 11.18] : [11.0, 8.97, 8.26]
  x = 1.98
  mostrados.forEach((p, i) => {
    const w = larguras[i]
    const cor = cores[i % cores.length]
    const xi = x + 0.91
    const wi = w - 1.82
    partes.push(ret({ x, y: 7.4, w, h: 9.31, cor: PAINEL }))
    partes.push(traco({ x, y: 7.47, w, cor, pt: 4 }))
    partes.push(texto({ x: xi, y: 8.32, w: wi, h: 0.58, runs: [{ t: `${p.sigla} · ${(p.valor / total * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`, sz: 1200, f: 'm', spc: 95, cor: C.cinza }] }))
    partes.push(texto({ x: xi, y: 9.04, w: wi, h: 1.69, runs: [{ t: p.nome, sz: 2000, b: true, f: 'g' }] }))
    partes.push(texto({ x: xi, y: 10.87, w: wi, h: 2.09, runs: [{ t: curto(p.valor).replace(/,(\d)\d mi$/, ',$1 mi'), sz: w > 12 ? 5200 : 4400, b: true, f: 'g', cor }] }))
    const itens = p.itens.sort((a, b) => b.valor - a.valor).slice(0, 4)
    const y0 = 16.4 - itens.length * 0.955
    itens.forEach((l, k) => {
      const y = y0 + k * 0.955
      const casa = w > 12 ? l.casa : l.casa.split(' ')[0]
      partes.push(texto({ x: xi, y, w: wi - 2.3, h: 0.62, runs: [{ t: `${l.sigla} · ${casa} `, sz: 1300 }, { t: `· ${l.rp}`, sz: 1300, cor: C.cinza }] }))
      partes.push(texto({ x: xi + wi - 2.3, y, w: 2.3, h: 0.62, algn: 'r', runs: [{ t: `${dec(l.valor / 1e6, 1)} mi`, sz: 1300, b: true, f: 'm' }] }))
      if (k < itens.length - 1) partes.push(traco({ x: xi, y: y + 0.74, w: wi, cor: C.linha, pt: 0.5 }))
    })
    x += w + gap
  })
  partes.push(fonte(`Valores indicativos, sujeitos a corte e adequação no Relatório Setorial de Defesa · Fonte: SIGA Brasil · extraído em ${carga.dataDados}`))
  return { slide: escuro(partes.join('')), siglas: projetos.map((p) => p.sigla) }
}

// ------------------------------------------------------------ montagem ---
export async function exportarPortfolioCompleto(d) {
  reiniciarIds()
  definirEscala(1)
  const carga = await prepararCarga(d)
  const hist = d.historico || { exercito: [], defesa: [] }
  const anosBase = [...new Set(hist.exercito.map((r) => Number(r.ano)))].filter(Boolean)
  const atual = Number(carga.capa?.ano) || Math.max(...anosBase)
  const eleitorais = anosEleitorais(anosBase, atual)
  const series = eleitorais.map((a) => metricasAno(hist.exercito, hist.defesa, a))
  const valorDoAno = (ano) => hist.exercito.filter((r) => Number(r.ano) === ano && String(r.rp) === '6').reduce((s, r) => s + (r.valor || 0), 0)
  const parlDoAno = (ano) => qtdParlamentaresDe(hist.exercito.filter((r) => Number(r.ano) === ano && String(r.rp) === '6'))

  // Seção IV: projetos (calculado antes, para o sumário)
  const projetos = d.comissoes ? slideProjetos(carga, d.comissoes) : null

  const secaoI = series.length
    ? [divisoriaI(series), slideMelhorResultado(series), slideApoiadores(series), slidePerda(series, valorDoAno), slideOQueEsperar(series, parlDoAno)].filter(Boolean)
    : []
  const slides = [
    capa(carga),
    sumario({
      destaque: 'I',
      subI: series.length ? `Comparação entre os anos eleitorais de ${listaE(series.map((s) => String(s.ano)))}.` : undefined,
      subIV: projetos ? `Projetos estratégicos: ${listaE(projetos.siglas.slice(0, 3))}.` : undefined,
    }),
    ...secaoI,
    ...slidesSecaoII(carga),
  ]

  // Seções III e IV: o desenho do portfólio por C Mil A, a 2/3 da escala.
  definirEscala(2 / 3)
  const secaoIII = await slidesSecaoIII(carga)
  const comissoes = d.comissoes && d.comissoes.grupos.length ? slidesComissoes(carga, d.comissoes) : []
  definirEscala(1)
  slides.push(...secaoIII)
  if (comissoes.length) {
    const [div, ...tabelas] = comissoes
    slides.push(div, ...(projetos ? [projetos.slide] : []), ...tabelas)
  }
  slides.push(contracapa(carga))
  return baixarPacote(carga, slides, 'portfolio de emendas')
}
