import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import ChecklistCard from "./ChecklistCard.jsx";
import { expandirEventos } from "./agenda.js";
import { useAcesso, temAcesso } from "../acessos.js";
import { carregarDados, filtrarRegistros, resumo, valorImpositivas, fmtMilhoes, fmtInt } from "../loa/dados.js";
import { filtrarPLOA, somaPL, somaAutografo, autografoIndisponivel, fmtBi } from "../loa/ploa.js";
import { filtrarExecucao, somaTotais, porRP } from "../loa/execucao.js";

// Página INÍCIO: o painel de abertura do aplicativo. Reúne, numa tela, os
// números do exercício (LOA), a agenda do dia, as pendências, os contatos
// parlamentares (Métricas) e as emendas impositivas. Cada cartão leva ao módulo
// de origem e só aparece para quem tem acesso a ele.

// dados.json do LOA: uma busca por sessão, compartilhada entre as visitas.
let dadosLoa = null;
const carregarLoa = () => (dadosLoa ??= carregarDados().catch((e) => { dadosLoa = null; throw e; }));

const MESES_CURTO = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const p2 = (n) => String(n).padStart(2, "0");
const hm = (ms) => { const d = new Date(ms); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const pct = (v) => `${v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const sinal = (v) => (v >= 0 ? "+" : "−");

// Abre o LOA direto numa subaba (o LOA lê ?aba= da URL ao montar).
function irLoa(setAba, sub) {
  const u = new URL(window.location.href);
  if (sub && sub !== "dashboard") u.searchParams.set("aba", sub); else u.searchParams.delete("aba");
  window.history.replaceState(null, "", u);
  setAba("loa");
}

export default function Inicio({ allRecords = [], calendario = {}, checklists = {}, setAba, setView }) {
  const acesso = useAcesso();
  const podeLoa = temAcesso(acesso.pode, "loa");
  const podeAgenda = acesso.pode("calendario.agenda");
  const podePend = acesso.pode("calendario.pendencias");
  const podeMet = temAcesso(acesso.pode, "metricas");

  const [dados, setDados] = useState(null);
  const [erroLoa, setErroLoa] = useState("");
  const [ano, setAno] = useState(null);
  useEffect(() => {
    if (!podeLoa) return;
    let vivo = true;
    carregarLoa().then((d) => { if (vivo) setDados(d); }).catch((e) => vivo && setErroLoa(e.message));
    return () => { vivo = false; };
  }, [podeLoa]);

  // Exercícios que as bases do LOA cobrem; a página abre no ano corrente.
  const anos = useMemo(() => {
    if (!dados) return [];
    const s = new Set([...(dados.anos || []), ...(dados.ploa?.anos || []), ...(dados.execucao?.anos || [])].map(Number));
    return [...s].filter(Boolean).sort((a, b) => a - b).slice(-3);
  }, [dados]);
  const anoSel = ano ?? (dados ? Number(dados.anoCorrente) || anos[anos.length - 1] : null);

  const loa = useMemo(() => {
    if (!dados || !anoSel) return null;
    const f = { ano: new Set([String(anoSel)]), orgao: new Set(["EXÉRCITO"]) };
    const ploa = filtrarPLOA(dados.ploa?.registros || [], f);
    const exec = filtrarExecucao(dados.execucao?.registros || [], f);
    const em = filtrarRegistros(dados.registros || [], f);
    const imp = valorImpositivas(em);
    const totalImp = imp.reduce((s, x) => s + x.valor, 0);
    const dep = imp.find((x) => x.chave === "rp6-dep")?.valor || 0;
    const sen = imp.find((x) => x.chave === "rp6-sen")?.valor || 0;
    return {
      pl: ploa.length ? somaPL(ploa) : null,
      aut: ploa.length && !autografoIndisponivel(dados.ploa?.fasesVazias || {}, [anoSel]) ? somaAutografo(ploa) : null,
      exec: exec.length ? somaTotais(exec) : null,
      rps: exec.length ? porRP(exec).filter((r) => r.valor > 0).sort((a, b) => b.valor - a.valor) : [],
      em: em.length ? resumo(em) : null,
      imp: { total: totalImp, dep, sen, outros: Math.max(totalImp - dep - sen, 0) },
    };
  }, [dados, anoSel]);

  // Agenda de hoje (com as recorrências), na cor de cada calendário.
  const hoje = new Date();
  const agenda = useMemo(() => {
    const ini = new Date(); ini.setHours(0, 0, 0, 0);
    const fim = ini.getTime() + 86400000 - 1;
    const cores = Object.fromEntries((calendario.calendarios || []).map((c) => [c.id, c.cor]));
    return expandirEventos(calendario.eventos || [], ini.getTime(), fim)
      .sort((a, b) => (b.diaInteiro - a.diaInteiro) || (a.inicio - b.inicio))
      .map((e) => ({ ...e, corHex: cores[e.cor] || "#6C7A72" }));
  }, [calendario.eventos, calendario.calendarios]);

  // Contatos parlamentares (Métricas): ano corrente, anterior e mês a mês.
  const contatos = useMemo(() => {
    const y = hoje.getFullYear();
    const doAno = allRecords.filter((r) => r.y === y);
    const meses = Array.from({ length: 12 }, (_, i) => doAno.filter((r) => r.m === i + 1).length);
    return { y, total: doAno.length, anterior: allRecords.filter((r) => r.y === y - 1).length, meses };
  }, [allRecords]); // eslint-disable-line react-hooks/exhaustive-deps
  const maxMes = Math.max(1, ...contatos.meses);

  const dataTxt = `${DIAS[hoje.getDay()]} · ${hoje.getDate()} de ${MESES[hoje.getMonth()]} de ${hoje.getFullYear()}`;
  const maxRp = loa?.rps?.length ? loa.rps[0].valor : 1;
  const escala = (v) => Math.max(1.2, Math.sqrt(Math.max(v, 0) / maxRp) * 100); // raiz: RPs pequenos ainda aparecem

  const kpis = loa ? [
    { rotulo: "PL do Executivo", valor: loa.pl != null ? fmtBi(loa.pl) : "—", destaque: true, sub: "ploa-dashboard",
      nota: loa.pl == null ? `sem PLOA ${anoSel} na base`
        : loa.aut != null ? `${sinal(loa.aut - loa.pl)} ${fmtMilhoes(Math.abs(loa.aut - loa.pl))} no rito · autógrafo ${fmtBi(loa.aut)}`
        : "autógrafo ainda não disponível" },
    { rotulo: "Dotação autorizada", valor: loa.exec ? fmtBi(loa.exec.aut) : "—", sub: "exec-dashboard",
      nota: !loa.exec ? `sem execução ${anoSel} na base`
        : loa.exec.ini ? `${loa.exec.aut >= loa.exec.ini ? "▲" : "▼"} ${pct(Math.abs((loa.exec.aut - loa.exec.ini) / loa.exec.ini * 100))} sobre a dotação inicial` : "" },
    { rotulo: "Contenção de gastos", valor: loa.exec ? fmtBi(loa.exec.cont) : "—", alerta: true, sub: "exec-dashboard",
      nota: loa.exec ? "em contenção no exercício" : `sem execução ${anoSel} na base` },
    { rotulo: "Emendas ao PLOA", valor: loa.em ? fmtBi(loa.em.valorTotal) : "—", sub: "dashboard",
      nota: loa.em ? `${fmtInt(loa.em.qtdEmendas)} emendas · ${fmtInt(loa.em.qtdParlamentares)} parlamentares` : `sem emendas ${anoSel} na base` },
  ] : [];

  return (
    <div className="inicio">
      <header className="ini-cab">
        <div className="ini-cab-txt">
          <span className="ini-data">{dataTxt}</span>
          <h1 className="ini-titulo">Início</h1>
        </div>
        {podeLoa && anos.length > 1 && (
          <div className="ini-anos" role="group" aria-label="Exercício">
            {anos.map((a) => (
              <button key={a} type="button" className={`ini-ano ${a === anoSel ? "ini-ano-on" : ""}`}
                aria-pressed={a === anoSel} onClick={() => setAno(a)}>{a}</button>
            ))}
          </div>
        )}
      </header>

      {podeLoa && (
        <section className="ini-kpis" aria-label={`Indicadores do exercício ${anoSel || ""}`}>
          {!loa && !erroLoa && [0, 1, 2, 3].map((i) => <div key={i} className="ini-kpi ini-carregando" aria-hidden="true" />)}
          {erroLoa && <p className="ini-erro">Não foi possível carregar os números do LOA ({erroLoa}).</p>}
          {kpis.map((k) => (
            <button key={k.rotulo} type="button" className={`ini-kpi${k.destaque ? " ini-kpi-destaque" : ""}`}
              onClick={() => irLoa(setAba, k.sub)} title={`Abrir no LOA · exercício ${anoSel} · Exército`}>
              <span className="ini-kpi-rot">{k.rotulo}</span>
              <span className="ini-kpi-val">{k.valor}</span>
              <span className={`ini-kpi-nota${k.alerta ? " ini-alerta" : ""}`}>{k.nota}</span>
            </button>
          ))}
        </section>
      )}

      <section className="ini-grade">
        {podeLoa && loa?.rps?.length > 0 && (
          <article className="ini-card ini-card-largo">
            <div className="ini-card-cab">
              <div>
                <h2>Dotação autorizada por resultado primário</h2>
                <p className="ini-card-sub">Exercício {anoSel} · Exército · barra = autorizado, traço = dotação inicial</p>
              </div>
              <span className="ini-card-total">{fmtBi(loa.exec.aut)}</span>
            </div>
            <div className="ini-rps">
              {loa.rps.map((r) => {
                const v = r.pl ? (r.valor - r.pl) / r.pl * 100 : null;
                return (
                  <div key={r.rp} className="ini-rp">
                    <span className="ini-rp-rot">{r.rotulo}</span>
                    <div className="ini-rp-trilho" aria-hidden="true">
                      <div className="ini-rp-barra" style={{ width: `${escala(r.valor)}%` }} />
                      {r.pl > 0 && <div className="ini-rp-traco" style={{ left: `calc(${escala(r.pl)}% - 1px)` }} />}
                    </div>
                    <span className="ini-rp-val">
                      {fmtBi(r.valor)}{v != null && <span className={v < 0 ? "ini-neg" : "ini-pos"}> {v >= 0 ? "+" : "−"}{pct(Math.abs(v))}</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          </article>
        )}

        {podeAgenda && (
          <article className="ini-card">
            <div className="ini-card-cab">
              <h2>Agenda de hoje</h2>
              <button type="button" className="ini-link" onClick={() => setAba("calendario")}>Calendário <ArrowRight size={14} /></button>
            </div>
            {agenda.length === 0 ? (
              <p className="ini-vazio">Nenhum compromisso hoje.</p>
            ) : (
              <ul className="ini-agenda">
                {agenda.slice(0, 6).map((e, i) => (
                  <li key={`${e.id}-${i}`}>
                    <span className="ini-ag-hora">{e.diaInteiro ? "Dia" : hm(e.inicio)}</span>
                    <span className="ini-ag-cor" style={{ background: e.corHex }} aria-hidden="true" />
                    <span className="ini-ag-txt">
                      <span className="ini-ag-tit">{e.titulo}</span>
                      {e.local && <span className="ini-ag-local">{e.local}</span>}
                    </span>
                  </li>
                ))}
                {agenda.length > 6 && <li className="ini-mais">+ {agenda.length - 6} no Calendário</li>}
              </ul>
            )}
          </article>
        )}

        {podePend && (
          <div className="ini-pend">
            <ChecklistCard titulo="Pendências" lista="pendencias" className="chk-card-inicio" recolherConcluidos
              acao={<button type="button" className="ini-link" onClick={() => setAba("calendario")}>Calendário <ArrowRight size={14} /></button>}
              itens={(checklists.itens || []).filter((i) => i.lista === "pendencias")}
              adicionar={checklists.adicionar} alternar={checklists.alternar}
              editar={checklists.editar} remover={checklists.remover} reordenar={checklists.reordenar} />
          </div>
        )}

        {podeMet && (
          <article className="ini-card">
            <div className="ini-card-cab">
              <h2>Contatos parlamentares</h2>
              <button type="button" className="ini-link" onClick={() => { setView?.("dashboard"); setAba("metricas"); }}>Métricas <ArrowRight size={14} /></button>
            </div>
            <div className="ini-grande">
              <span className="ini-grande-val">{fmtInt(contatos.total)}</span>
              <span className="ini-card-sub">contatos em {contatos.y} · {fmtInt(contatos.anterior)} em {contatos.y - 1}</span>
            </div>
            <div className="ini-meses" role="img" aria-label={`Contatos por mês em ${contatos.y}`}>
              {contatos.meses.map((n, i) => (
                <div key={i} className="ini-mes" title={`${MESES_CURTO[i]}: ${n}`}>
                  <div className={`ini-mes-barra${n === maxMes && n > 0 ? " ini-mes-pico" : ""}`} style={{ height: `${Math.max(n ? 4 : 2, n / maxMes * 72)}px` }} />
                  <span>{MESES_CURTO[i].charAt(0)}</span>
                </div>
              ))}
            </div>
          </article>
        )}

        {podeLoa && loa?.em && (
          <article className="ini-card ini-card-latao">
            <span className="ini-kpi-rot ini-latao">Emendas impositivas · PLOA {anoSel}</span>
            <span className="ini-grande-val">{loa.imp.total ? fmtMilhoes(loa.imp.total) : "—"}</span>
            <span className="ini-card-sub">
              RP6 + RP7{loa.em.valorTotal ? ` · ${pct(loa.imp.total / loa.em.valorTotal * 100)} do total solicitado ao Exército` : ""}
            </span>
            {loa.imp.total > 0 && (
              <>
                <div className="ini-pilha" aria-hidden="true">
                  <div style={{ width: `${loa.imp.dep / loa.imp.total * 100}%`, background: "#6FD39A" }} />
                  <div style={{ width: `${loa.imp.sen / loa.imp.total * 100}%`, background: "#4FA3D9" }} />
                  <div style={{ flex: 1, background: "#D9B866" }} />
                </div>
                <div className="ini-legenda">
                  <span><i style={{ background: "#6FD39A" }} />Dep. Federal {pct(loa.imp.dep / loa.imp.total * 100)}</span>
                  <span><i style={{ background: "#4FA3D9" }} />Senador {pct(loa.imp.sen / loa.imp.total * 100)}</span>
                  <span><i style={{ background: "#D9B866" }} />Bancadas e outros {pct(loa.imp.outros / loa.imp.total * 100)}</span>
                </div>
              </>
            )}
            <button type="button" className="ini-link ini-link-fim" onClick={() => irLoa(setAba, "dashboard")}>
              Abrir Resultado LEXOR <ArrowRight size={14} />
            </button>
          </article>
        )}
      </section>
    </div>
  );
}
