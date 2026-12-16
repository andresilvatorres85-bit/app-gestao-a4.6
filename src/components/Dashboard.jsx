import { useState, useMemo, useRef } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, Cell, LabelList, ReferenceLine,
} from "recharts";
import { FileDown, Check, Plus, ArrowRight } from "lucide-react";
import ChartCard from "./ChartCard.jsx";
import PainelObjetoEmendas from "./PainelObjetoEmendas.jsx";
import { MESES, PAPEL_LABEL_CURTO, ESP_LABEL, ESP_COR } from "../constants.js";
import { todayParts, fmtData, chaveOrdenacao } from "../helpers.js";
import {
  exportarPainelPptx,
  dadosEvolucaoMensal, dadosPorFuncao, dadosPorEspectro, dadosTopGabinetes, dadosTopPartidos,
} from "../exportUtils.js";

// Cores das séries por ano (evolução mensal): o ano mais recente em latão.
const COR_ANOS = ["#D9B866", "#6FD39A", "#4FA3D9", "#E57C68", "#A7B3AA", "#B0862E"];
const TOOLTIP = { borderRadius: 10, border: "1px solid rgba(255,255,255,0.14)", fontSize: 13, background: "#111A15", color: "#EAF0EA" };

// Mapa do Brasil em ladrilhos (uma casa por UF): [coluna, linha].
const UF_LADRILHOS = {
  RR: [2, 0], AP: [3, 0],
  AM: [1, 1], PA: [2, 1], MA: [3, 1], CE: [4, 1], RN: [5, 1],
  AC: [0, 2], RO: [1, 2], TO: [2, 2], PI: [3, 2], PB: [4, 2], PE: [5, 2],
  MT: [1, 3], GO: [2, 3], BA: [3, 3], AL: [4, 3], SE: [5, 3],
  MS: [1, 4], DF: [2, 4], MG: [3, 4], ES: [4, 4],
  SP: [2, 5], RJ: [3, 5], PR: [2, 6], SC: [2, 7], RS: [2, 8],
};
const fmt = (n) => n.toLocaleString("pt-BR");
const pctVar = (atual, antes) => (antes ? ((atual - antes) / antes) * 100 : null);

// Detecta se é tela estreita (celular) para ocultar rótulos fixos e evitar poluição
function useIsMobile() {
  const [mobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 680);
  return mobile;
}

// `onDetalhar({ nome | partido | uf })` abre o Histórico já filtrado;
// `onNovo()` vai para a aba Lançar.
export default function Dashboard({ allRecords, novos, objetoEmendas = [], onEditarObjeto, onExcluirObjeto, onDetalhar, onNovo }) {
  const isMobile = useIsMobile();

  const anosDisponiveis = useMemo(() => {
    const s = new Set(allRecords.map(r => r.y));
    return Array.from(s).sort((a, b) => b - a);
  }, [allRecords]);

  // seleção MÚLTIPLA de anos — inicia com o ano mais recente
  const [anosSel, setAnosSel] = useState(() => (anosDisponiveis[0] ? [anosDisponiveis[0]] : []));
  const [exportando, setExportando] = useState(false);

  function toggleAno(ano) {
    setAnosSel(prev => {
      if (prev.includes(ano)) {
        const novo = prev.filter(a => a !== ano);
        return novo.length ? novo : prev; // nunca deixa vazio
      }
      return [...prev, ano].sort((a, b) => a - b);
    });
  }

  const anosOrd = useMemo(() => [...anosSel].sort((a, b) => a - b), [anosSel]);

  // Filtro de meses (switches Jan–Dez). Começa com todos ligados; desligue os
  // que quiser excluir. Conjunto vazio ou completo = sem filtro de mês.
  const MESES_NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const [mesesSel, setMesesSel] = useState(() => new Set(MESES_NUMS));
  const todosMeses = mesesSel.size === 0 || mesesSel.size === 12;
  function toggleMes(m) {
    setMesesSel(prev => {
      // Sem filtro ativo (todos) → clicar num mês seleciona só ele.
      if (prev.size === 0 || prev.size === 12) return new Set([m]);
      const s = new Set(prev);
      s.has(m) ? s.delete(m) : s.add(m);
      return s; // vazio volta a significar "todos" (ver todosMeses)
    });
  }
  const mesTexto = todosMeses
    ? "Todos"
    : [...mesesSel].sort((a, b) => a - b).map(m => MESES[m]).join(", ");

  // registros dentro dos anos e meses selecionados
  const registrosSel = useMemo(
    () => allRecords.filter(r => anosSel.includes(r.y) && (todosMeses || mesesSel.has(r.m))),
    [allRecords, anosSel, mesesSel, todosMeses]
  );

  // Alterações de emenda (objeto_emendas) no mesmo recorte de ano/mês do Painel,
  // para o card "Alterações em emendas parlamentares" reagir aos filtros.
  const objetoEmendasSel = useMemo(
    () => objetoEmendas.filter(o => anosSel.includes(o.ano) && (todosMeses || mesesSel.has(o.mes))),
    [objetoEmendas, anosSel, mesesSel, todosMeses]
  );

  const totalGeral = allRecords.length;
  const totalPeriodo = registrosSel.length;
  const hoje = todayParts();
  const totalMes = allRecords.filter(r => r.y === hoje.y && r.m === hoje.m).length;
  const mesAnt = hoje.m === 1 ? { y: hoje.y - 1, m: 12 } : { y: hoje.y, m: hoje.m - 1 };
  const totalMesAnt = allRecords.filter(r => r.y === mesAnt.y && r.m === mesAnt.m).length;

  // Comparação com o ano anterior (só com UM ano selecionado): os mesmos meses
  // do ano anterior; no ano corrente, só até a data de hoje, para ser justo.
  const comparacao = useMemo(() => {
    if (anosOrd.length !== 1) return null;
    const ano = anosOrd[0];
    const anterior = allRecords.filter(r => {
      if (r.y !== ano - 1 || !(todosMeses || mesesSel.has(r.m))) return false;
      if (ano !== hoje.y) return true;
      return r.m < hoje.m || (r.m === hoje.m && (r.d || 1) <= hoje.d);
    }).length;
    return { ano, anterior, pct: pctVar(totalPeriodo, anterior), ateHoje: ano === hoje.y };
  }, [allRecords, anosOrd, mesesSel, todosMeses, totalPeriodo, hoje.y, hoje.m, hoje.d]);

  const distintos = useMemo(() => new Set(registrosSel.map(r => (r.n || "").trim().toUpperCase()).filter(Boolean)).size, [registrosSel]);

  // Contatos por UF (parlamentares e assessores; AsPar EB = estado do assessor).
  const porUf = useMemo(() => {
    const c = {};
    for (const r of registrosSel) if (r.uf && UF_LADRILHOS[r.uf]) c[r.uf] = (c[r.uf] || 0) + 1;
    return c;
  }, [registrosSel]);
  const maxUf = Math.max(1, ...Object.values(porUf));
  const topUfs = Object.entries(porUf).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Últimos lançamentos (todos os registros, independente do filtro).
  const ultimos = useMemo(() => [...allRecords]
    .sort((a, b) => chaveOrdenacao(b) - chaveOrdenacao(a) || (b.criadoEm || 0) - (a.criadoEm || 0))
    .slice(0, 8), [allRecords]);

  // ---- Evolução mensal: uma série por ano selecionado ----
  const evolucaoMensal = useMemo(() => {
    const arr = [];
    for (let m = 1; m <= 12; m++) {
      const linha = { mes: MESES[m] };
      for (const ano of anosOrd) {
        linha[String(ano)] = registrosSel.filter(r => r.y === ano && r.m === m).length;
      }
      arr.push(linha);
    }
    return arr;
  }, [registrosSel, anosOrd]);

  // ---- Por função (somado no período) ----
  const porPapel = useMemo(() => {
    const ordem = ["S", "AS", "D", "AD", "C", "AE", "OM"];
    return ordem.map(code => ({
      papel: PAPEL_LABEL_CURTO[code],
      total: registrosSel.filter(r => r.role === code).length,
    }));
  }, [registrosSel]);

  // ---- Por espectro (somado no período) ----
  const porEspectro = useMemo(() => {
    const ordem = ["E", "D", "C"];
    return ordem.map(code => ({
      espectro: ESP_LABEL[code],
      total: registrosSel.filter(r => r.esp === code).length,
      cor: code,
    }));
  }, [registrosSel]);

  // ---- Top 10 gabinetes/consultor/aspar (somado) ----
  const topGabinetes = useMemo(() => {
    const cont = {};
    for (const r of registrosSel) {
      const chave = r.n || "—";
      cont[chave] = (cont[chave] || 0) + 1;
    }
    return Object.entries(cont)
      .sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([nome, total]) => ({ nome, total }));
  }, [registrosSel]);

  // ---- Top 10 partidos (somado) ----
  const topPartidos = useMemo(() => {
    const cont = {};
    for (const r of registrosSel) {
      if (!r.p || r.role === "OM") continue; // OM não é partido nem consultoria
      cont[r.p] = (cont[r.p] || 0) + 1;
    }
    return Object.entries(cont)
      .sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([sigla, total]) => ({ sigla, total }));
  }, [registrosSel]);

  const filtros = { anos: anosOrd, mes: mesTexto, papel: "Todos" };
  // média dos meses já decorridos (um ano selecionado), para a linha de referência
  const mediaMensal = useMemo(() => {
    if (anosOrd.length !== 1) return null;
    const ano = anosOrd[0];
    const meses = evolucaoMensal.map((l, i) => ({ m: i + 1, v: l[String(ano)] }))
      .filter(x => (todosMeses || mesesSel.has(x.m)) && (ano < hoje.y || x.m <= hoje.m));
    return meses.length ? meses.reduce((s, x) => s + x.v, 0) / meses.length : null;
  }, [evolucaoMensal, anosOrd, todosMeses, mesesSel, hoje.y, hoje.m]);
  const corAno = (i) => COR_ANOS[(anosOrd.length - 1 - i) % COR_ANOS.length];

  async function exportarPainel() {
    setExportando(true);
    try {
      await exportarPainelPptx({
        registros: registrosSel,
        anos: anosOrd,
        meses: todosMeses ? null : [...mesesSel],
        resumo: { totalGeral, totalPeriodo, totalMes },
        alteracoes: objetoEmendasSel,
      });
    } catch (e) {
      console.error("Falha ao exportar painel:", e);
    }
    setExportando(false);
  }

  // rótulos: fixos no desktop, ocultos no celular (mantém tooltip no hover)
  const mostrarRotulos = !isMobile;

  const kpis = [
    { rotulo: anosOrd.length > 1 ? `Contatos em ${anosOrd.join(" + ")}` : `Contatos em ${anosOrd[0] ?? ""}`, valor: fmt(totalPeriodo), destaque: true,
      nota: todosMeses ? "todos os meses" : mesTexto },
    { rotulo: comparacao ? `Comparado a ${comparacao.ano - 1}` : "Comparado ao ano anterior",
      valor: comparacao?.pct == null ? "—" : `${comparacao.pct >= 0 ? "▲" : "▼"} ${Math.abs(comparacao.pct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`,
      tom: comparacao?.pct == null ? "" : comparacao.pct >= 0 ? "pos" : "neg",
      nota: !comparacao ? "selecione um único ano" : `${fmt(comparacao.anterior)} no mesmo período${comparacao.ateHoje ? " (até hoje)" : ""}` },
    { rotulo: "Neste mês", valor: fmt(totalMes), nota: `${fmt(totalMesAnt)} em ${MESES[mesAnt.m]}/${mesAnt.y}` },
    { rotulo: "Gabinetes e pessoas", valor: fmt(distintos), nota: `distintos no período · ${fmt(totalGeral)} contatos desde mai/24` },
  ];

  return (
    <div className="view-pad met-painel">
      <header className="met-cab">
        <div className="met-cab-txt">
          <span className="met-eyebrow">Métricas · contatos parlamentares</span>
          <h1 className="page-title">Painel</h1>
          <p className="page-sub">Consolidado de visitas e reuniões da Subassessoria de Orçamento</p>
        </div>
        <div className="met-cab-acoes">
          {onNovo && <button className="btn btn-ghost" onClick={onNovo}><Plus size={16} /> Novo lançamento</button>}
          <button className="btn btn-primary" onClick={exportarPainel} disabled={exportando}>
            <FileDown size={16} /> {exportando ? "Gerando…" : "Exportar PPTX"}
          </button>
        </div>
      </header>

      <section className="met-filtros" aria-label="Filtros do painel">
        <div className="met-filtro">
          <span className="met-filtro-rot">Anos</span>
          <div className="year-chips">
            {anosDisponiveis.map(a => (
              <button key={a} className={`year-chip ${anosSel.includes(a) ? "year-chip-active" : ""}`}
                aria-pressed={anosSel.includes(a)} onClick={() => toggleAno(a)}>
                {anosSel.includes(a) && <Check size={12} />} {a}
              </button>
            ))}
          </div>
        </div>
        <div className="met-filtro">
          <span className="met-filtro-rot">Meses</span>
          <div className="year-chips">
            <button className={`year-chip ${todosMeses ? "year-chip-active" : ""}`} aria-pressed={todosMeses}
              onClick={() => setMesesSel(new Set(MESES_NUMS))}>
              {todosMeses && <Check size={12} />} Todos
            </button>
            {MESES_NUMS.map(m => (
              <button key={m} className={`year-chip ${!todosMeses && mesesSel.has(m) ? "year-chip-active" : ""}`}
                aria-pressed={!todosMeses && mesesSel.has(m)} onClick={() => toggleMes(m)}>
                {!todosMeses && mesesSel.has(m) && <Check size={12} />} {MESES[m]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="met-kpis" aria-label="Indicadores">
        {kpis.map(k => (
          <div key={k.rotulo} className={`met-kpi${k.destaque ? " met-kpi-destaque" : ""}`}>
            <span className="met-kpi-rot">{k.rotulo}</span>
            <span className={`met-kpi-val${k.tom ? ` met-${k.tom}` : ""}`}>{k.valor}</span>
            <span className="met-kpi-nota">{k.nota}</span>
          </div>
        ))}
      </section>

      <ChartCard titulo="Evolução mensal" tipo="evolucao" dadosExport={dadosEvolucaoMensal(registrosSel, anosOrd)} filtros={filtros}>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={evolucaoMensal} margin={{ top: 18, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
            <XAxis dataKey="mes" tick={{ fontSize: 12, fill: "#8E9C92" }} axisLine={{ stroke: "rgba(255,255,255,0.1)" }} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "#8E9C92" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            {anosOrd.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
            {mediaMensal != null && mediaMensal > 0 && (
              <ReferenceLine y={mediaMensal} stroke="#A7B3AA" strokeDasharray="5 5"
                label={{ value: `média ${mediaMensal.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}/mês`, position: "insideTopRight", fill: "#A7B3AA", fontSize: 11 }} />
            )}
            {anosOrd.map((ano, i) => (
              <Bar key={ano} dataKey={String(ano)} fill={corAno(i)} radius={[5, 5, 0, 0]} maxBarSize={anosOrd.length > 2 ? 16 : 30}>
                {mostrarRotulos && anosOrd.length === 1 && (
                  <LabelList dataKey={String(ano)} position="top" fontSize={11} fill="#CFD8D1" formatter={v => v || ""} />
                )}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="two-col">
        <ChartCard titulo="Por função" tipo="funcao" dadosExport={dadosPorFuncao(registrosSel)} filtros={filtros}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={porPapel} layout="vertical" margin={{ top: 4, right: 38, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: "#8E9C92" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="papel" tick={{ fontSize: 12, fill: "#EAF0EA" }} axisLine={false} tickLine={false} width={92} />
              <Tooltip contentStyle={TOOLTIP} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="total" fill="#6FD39A" radius={[0, 5, 5, 0]} maxBarSize={20}>
                {mostrarRotulos && <LabelList dataKey="total" position="right" fontSize={11} fill="#EAF0EA" formatter={v => v || ""} />}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard titulo="Por espectro" tipo="espectro" dadosExport={dadosPorEspectro(registrosSel)} filtros={filtros}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={porEspectro} margin={{ top: 20, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
              <XAxis dataKey="espectro" tick={{ fontSize: 12, fill: "#8E9C92" }} axisLine={{ stroke: "rgba(255,255,255,0.1)" }} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#8E9C92" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="total" radius={[5, 5, 0, 0]} maxBarSize={64}>
                {porEspectro.map((entry, i) => <Cell key={i} fill={ESP_COR[entry.cor]} />)}
                {mostrarRotulos && <LabelList dataKey="total" position="top" fontSize={11} fill="#EAF0EA" formatter={v => v || ""} />}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="two-col">
        <ChartCard titulo="10 mais visitados/contatados" tipo="topGabinetes" dadosExport={dadosTopGabinetes(registrosSel)} filtros={filtros}>
          <ResponsiveContainer width="100%" height={Math.max(260, topGabinetes.length * 32)}>
            <BarChart data={topGabinetes} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: "#8E9C92" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="nome" tick={{ fontSize: 11, fill: "#EAF0EA" }} axisLine={false} tickLine={false} width={isMobile ? 110 : 170} />
              <Tooltip contentStyle={TOOLTIP} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="total" fill="#6FD39A" radius={[0, 5, 5, 0]} maxBarSize={20} cursor={onDetalhar ? "pointer" : undefined}
                onClick={onDetalhar ? (d) => onDetalhar({ nome: d?.nome ?? d?.payload?.nome }) : undefined}>
                {mostrarRotulos && <LabelList dataKey="total" position="right" fontSize={11} fill="#EAF0EA" formatter={v => v || ""} />}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {onDetalhar && <p className="met-dica">Clique numa barra para ver os contatos no Histórico.</p>}
        </ChartCard>

        <ChartCard titulo="10 partidos mais visitados/contatados" tipo="topPartidos" dadosExport={dadosTopPartidos(registrosSel)} filtros={filtros}>
          <ResponsiveContainer width="100%" height={Math.max(260, topPartidos.length * 32)}>
            <BarChart data={topPartidos} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: "#8E9C92" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="sigla" tick={{ fontSize: 12, fill: "#EAF0EA" }} axisLine={false} tickLine={false} width={isMobile ? 80 : 110} />
              <Tooltip contentStyle={TOOLTIP} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="total" fill="#D9B866" radius={[0, 5, 5, 0]} maxBarSize={20} cursor={onDetalhar ? "pointer" : undefined}
                onClick={onDetalhar ? (d) => onDetalhar({ partido: d?.sigla ?? d?.payload?.sigla }) : undefined}>
                {mostrarRotulos && <LabelList dataKey="total" position="right" fontSize={11} fill="#EAF0EA" formatter={v => v || ""} />}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {onDetalhar && <p className="met-dica">Clique numa barra para ver os contatos no Histórico.</p>}
        </ChartCard>
      </div>

      <div className="two-col">
        <section className="panel met-mapa">
          <div className="panel-title-row"><h2 className="panel-title">Contatos por estado</h2></div>
          <p className="met-sub">UF do parlamentar (ou do assessor, no AsPar EB) · no período selecionado</p>
          <div className="met-mapa-corpo">
            <div className="met-uf-grade" role="group" aria-label="Mapa do Brasil por UF">
              {Object.entries(UF_LADRILHOS).map(([uf, [c, l]]) => {
                const n = porUf[uf] || 0;
                const a = n ? 0.18 + 0.82 * (n / maxUf) : 0;
                return (
                  <button key={uf} type="button" className={`met-uf${n ? "" : " met-uf-zero"}`}
                    style={{ gridColumn: c + 1, gridRow: l + 1, background: n ? `rgba(111, 211, 154, ${a.toFixed(3)})` : undefined, color: a > 0.6 ? "#0A100D" : undefined }}
                    title={`${uf}: ${fmt(n)} contato${n === 1 ? "" : "s"}`} aria-label={`${uf}: ${n} contatos`}
                    disabled={!n || !onDetalhar} onClick={() => onDetalhar?.({ uf })}>
                    <b>{uf}</b><span>{n || ""}</span>
                  </button>
                );
              })}
            </div>
            <div className="met-mapa-lado">
              <span className="met-filtro-rot">Mais contatados</span>
              {topUfs.length === 0 && <p className="met-sub">Sem UF registrada no período.</p>}
              <ol className="met-uf-top">
                {topUfs.map(([uf, n]) => (
                  <li key={uf}><button type="button" onClick={() => onDetalhar?.({ uf })} disabled={!onDetalhar}>
                    <b>{uf}</b><span className="met-uf-barra"><i style={{ width: `${(n / maxUf) * 100}%` }} /></span><span>{fmt(n)}</span>
                  </button></li>
                ))}
              </ol>
              <div className="met-escala" aria-hidden="true"><span>menos</span><i /><span>mais</span></div>
            </div>
          </div>
        </section>

        <section className="panel met-ultimos">
          <div className="panel-title-row">
            <h2 className="panel-title">Últimos lançamentos</h2>
            {onDetalhar && <button type="button" className="ini-link" onClick={() => onDetalhar({})}>Histórico <ArrowRight size={14} /></button>}
          </div>
          <ul className="met-lista">
            {ultimos.map((r, i) => (
              <li key={r.id || i}>
                <span className="met-lista-data">{fmtData(r)}</span>
                <span className="met-lista-txt">
                  <b>{r.n}</b>
                  <span>{[r.role ? PAPEL_LABEL_CURTO[r.role] : null, r.p, r.uf].filter(Boolean).join(" · ")}</span>
                </span>
                <span className={`met-origem${r.origem === "novo" ? " met-origem-app" : ""}`}>{r.origem === "novo" ? (r.autor || "app") : "planilha"}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <PainelObjetoEmendas itens={objetoEmendasSel} onEditar={onEditarObjeto} onExcluir={onExcluirObjeto} />
    </div>
  );
}
