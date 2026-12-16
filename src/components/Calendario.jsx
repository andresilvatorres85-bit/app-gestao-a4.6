import { useState, useMemo, useEffect, useRef } from "react";
import {
  ChevronLeft, ChevronRight, Plus, X, Trash2, Save, Clock, MapPin, AlignLeft, Repeat, Pencil, Check, ChevronDown, GripVertical,
  Search, Download, Copy,
} from "lucide-react";
import { ModalFundo } from "./UI.jsx";
import ChecklistCard from "./ChecklistCard.jsx";
import { expandirEventos as expandir, baixarICS } from "./agenda.js";
import { useAcesso } from "../acessos.js";

// ---------------------------------------------------------------- utilidades
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
  "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MESES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const SEMANA_LONGO = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const HORAS = Array.from({ length: 24 }, (_, i) => i);
const H_ALTURA = 46;

const RECORRENCIAS = [
  ["nao", "Não se repete"],
  ["diaria", "Todos os dias"],
  ["semanal", "Toda semana"],
  ["mensal", "Todo mês"],
  ["anual", "Todo ano"],
];

// Paleta oferecida ao CRIAR um calendário novo.
const PALETA_NOVO = [
  "#3B6FB0", "#3F9D6B", "#C6543F", "#7A5AC2", "#C79A3A", "#3AA6A6", "#C25A93", "#6C7A72",
  "#2E8B99", "#8E44AD", "#D2691E", "#4CAF50", "#E5484D", "#5C6BC0", "#00897B", "#AD1457",
];
const NEUTRO = "#6C7A72"; // fallback de calendário removido

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
const startOfWeek = (d) => addDays(startOfDay(d), -startOfDay(d).getDay());
const startOfMonth = (d) => { const x = startOfDay(d); x.setDate(1); return x; };
const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const p2 = (n) => String(n).padStart(2, "0");
const ymd = (d) => { const x = new Date(d); return `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`; };
const hm = (ms) => { const d = new Date(ms); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const combinar = (data, hora) => {
  const [y, m, d] = data.split("-").map(Number);
  const [hh, mm] = (hora || "00:00").split(":").map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0).getTime();
};
const chipDe = (hex) => `${hex}38`; // ~22% alpha

function eventosDoDia(eventos, dia) {
  const ini = startOfDay(dia).getTime();
  const fim = ini + 86400000;
  return eventos
    .filter((e) => e.inicio != null && (e.fim ?? e.inicio) >= ini && e.inicio < fim)
    .sort((a, b) => (b.diaInteiro - a.diaInteiro) || (a.inicio - b.inicio));
}

function layoutColunas(evs) {
  const ord = [...evs].sort((a, b) => a.inicio - b.inicio || a.fim - b.fim);
  const postos = ord.map((e) => ({ e, col: 0, cols: 1 }));
  let grupo = [], fimGrupo = -Infinity;
  const fechar = () => { const n = Math.max(...grupo.map((p) => p.col)) + 1; grupo.forEach((p) => { p.cols = n; }); grupo = []; };
  for (const p of postos) {
    if (grupo.length && p.e.inicio >= fimGrupo) fechar();
    const usadas = new Set(grupo.filter((q) => (q.e.fim ?? q.e.inicio) > p.e.inicio).map((q) => q.col));
    let c = 0; while (usadas.has(c)) c++;
    p.col = c; grupo.push(p); fimGrupo = Math.max(fimGrupo, p.e.fim ?? p.e.inicio);
  }
  if (grupo.length) fechar();
  return postos;
}


// =========================================================================
// Vistas oferecidas (atalho de teclado entre parênteses).
const VISTAS = [["agenda", "Agenda", "A"], ["dia", "Dia", "D"], ["semana", "Semana", "S"], ["mes", "Mês", "M"]];
const DIA_MS = 86400000;
const relTempo = (min) => (min < 60 ? `em ${min} min` : min < 1440 ? `em ${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}` : `em ${Math.floor(min / 1440)} d`);
const normal = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function Calendario({
  eventos = [], calendarios = [], inserir, atualizar, excluir,
  excluirOcorrencia, atualizarOcorrencia,
  criarAgenda, renomearAgenda, excluirAgenda, reordenarAgendas,
  checklists = {}, carregado, erro, vistaInicial,
}) {
  // No celular abre na vista "Dia", no dia corrente; no computador, "Semana".
  const [vista, setVista] = useState(() => vistaInicial ||
    (typeof window !== "undefined" && window.matchMedia?.("(max-width: 860px)").matches ? "dia" : "semana"));
  const [cursor, setCursor] = useState(() => startOfDay(new Date()));
  const [modal, setModal] = useState(null);
  const [detalhe, setDetalhe] = useState(null);   // ocorrência aberta no cartão de resumo
  const [busca, setBusca] = useState("");
  const [agendaDias, setAgendaDias] = useState(60);
  const [pendentes, setPendentes] = useState({}); // remarcações (arrastar) aguardando o banco
  const [agora, setAgora] = useState(Date.now());
  const buscaRef = useRef(null);
  const [ocultos, setOcultos] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem("cal.ocultos") || "[]")); } catch { return new Set(); }
  });
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { setPendentes({}); }, [eventos]);

  const hoje = startOfDay(new Date(agora));
  const calMap = useMemo(() => Object.fromEntries(calendarios.map((c) => [c.id, c])), [calendarios]);
  const nomeCal = (id) => calMap[id]?.nome || "(sem calendário)";
  const estilo = (id) => {
    const c = calMap[id]; const hex = c?.cor || NEUTRO;
    return { bg: hex, chip: chipDe(hex), borda: hex };
  };
  const primeiroCal = calendarios[0]?.id || "azul";

  function toggleCal(id) {
    setOcultos((prev) => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      try { localStorage.setItem("cal.ocultos", JSON.stringify([...s])); } catch { /* ignore */ }
      return s;
    });
  }

  function irHoje() { setCursor(startOfDay(new Date())); setAgendaDias(60); }
  function passo(dir) {
    if (vista === "mes") setCursor((c) => addMonths(c, dir));
    else if (vista === "semana" || vista === "agenda") setCursor((c) => addDays(c, dir * 7));
    else setCursor((c) => addDays(c, dir));
  }

  const [rIni, rFim] = useMemo(() => {
    if (vista === "mes") { const ini = startOfWeek(startOfMonth(cursor)).getTime(); return [ini, ini + 42 * DIA_MS]; }
    if (vista === "semana") { const ini = startOfWeek(cursor).getTime(); return [ini, ini + 7 * DIA_MS]; }
    if (vista === "agenda") { const ini = startOfDay(cursor).getTime(); return [ini, ini + agendaDias * DIA_MS]; }
    const ini = startOfDay(cursor).getTime(); return [ini, ini + DIA_MS];
  }, [vista, cursor, agendaDias]);

  // Eventos dos calendários visíveis, já com as remarcações ainda não gravadas.
  const filtrados = useMemo(() => eventos
    .filter((e) => !ocultos.has(e.cor))
    .map((e) => (pendentes[e.id] ? { ...e, ...pendentes[e.id] } : e)), [eventos, ocultos, pendentes]);
  const visiveis = useMemo(() => expandir(filtrados, rIni, rFim), [filtrados, rIni, rFim]);

  // Busca: título, local e descrição, de um ano atrás a um ano à frente.
  const termo = normal(busca.trim());
  const resultados = useMemo(() => {
    if (termo.length < 2) return null;
    const ini = startOfDay(new Date()).getTime() - 365 * DIA_MS;
    return expandir(filtrados, ini, ini + 730 * DIA_MS)
      .filter((e) => normal(`${e.titulo} ${e.local} ${e.descricao}`).includes(termo))
      .sort((a, b) => a.inicio - b.inicio)
      .slice(0, 300);
  }, [filtrados, termo]);

  // Próximo compromisso (nas próximas 24 h), para o aviso do cabeçalho.
  const proximo = useMemo(() => expandir(filtrados, agora, agora + DIA_MS)
    .filter((e) => !e.diaInteiro && e.inicio >= agora)
    .sort((a, b) => a.inicio - b.inicio)[0] || null, [filtrados, agora]);
  const emCurso = useMemo(() => expandir(filtrados, agora - DIA_MS, agora)
    .filter((e) => !e.diaInteiro && e.inicio <= agora && (e.fim ?? e.inicio) > agora)
    .sort((a, b) => a.inicio - b.inicio)[0] || null, [filtrados, agora]);

  const titulo = useMemo(() => {
    if (vista === "mes") return cap(`${MESES[cursor.getMonth()]} de ${cursor.getFullYear()}`);
    if (vista === "dia") return cap(`${SEMANA_LONGO[cursor.getDay()]}, ${cursor.getDate()} de ${MESES[cursor.getMonth()]}`);
    if (vista === "agenda") return sameDay(cursor, hoje) ? "Próximos compromissos" : `A partir de ${cursor.getDate()} de ${MESES[cursor.getMonth()]}`;
    const ini = startOfWeek(cursor), fim = addDays(ini, 6);
    const mesmoMes = ini.getMonth() === fim.getMonth();
    return mesmoMes
      ? `${ini.getDate()} – ${fim.getDate()} de ${MESES[ini.getMonth()]}`
      : `${ini.getDate()} de ${MESES_CURTO[ini.getMonth()]} – ${fim.getDate()} de ${MESES_CURTO[fim.getMonth()]}`;
  }, [vista, cursor, hoje]);
  const anoTitulo = vista === "mes" ? "" : String((vista === "semana" ? addDays(startOfWeek(cursor), 6) : cursor).getFullYear());

  function novoEvento(dia, hora = null, minuto = 0) {
    const base = startOfDay(dia);
    const h = hora != null ? hora : Math.min(new Date().getHours() + 1, 22);
    const ini = new Date(base); ini.setHours(h, minuto, 0, 0);
    const fim = new Date(ini.getTime() + 3600000);
    setModal({
      id: null, titulo: "", diaInteiro: false, recorrencia: "nao",
      dataInicio: ymd(ini), horaInicio: hm(ini.getTime()),
      dataFim: ymd(fim), horaFim: hm(fim.getTime()),
      local: "", descricao: "", cor: primeiroCal,
    });
  }
  function editarEvento(oc) {
    const e = oc._base || oc;
    const recorrente = (e.recorrencia || "nao") !== "nao";
    // usa a data/hora DESTA ocorrência (para editar "somente este" fazer sentido).
    const ini = recorrente ? oc.inicio : e.inicio;
    const fim = recorrente ? (oc.fim ?? oc.inicio) : (e.fim ?? e.inicio);
    setDetalhe(null);
    setModal({
      id: e.id, baseId: e.id, recorrente, ocData: ymd(ini),
      baseInicio: e.inicio, baseFim: e.fim ?? e.inicio,
      titulo: e.titulo, diaInteiro: e.diaInteiro, recorrencia: e.recorrencia || "nao",
      dataInicio: ymd(ini), horaInicio: hm(ini),
      dataFim: ymd(fim), horaFim: hm(fim),
      local: e.local || "", descricao: e.descricao || "", cor: e.cor || primeiroCal,
    });
  }
  // Duplicar: abre um evento NOVO com os dados desta ocorrência (sem repetição).
  function duplicarEvento(oc) {
    const e = oc._base || oc;
    const fim = oc.fim ?? oc.inicio;
    setDetalhe(null);
    setModal({
      id: null, titulo: e.titulo, diaInteiro: e.diaInteiro, recorrencia: "nao",
      dataInicio: ymd(oc.inicio), horaInicio: hm(oc.inicio), dataFim: ymd(fim), horaFim: hm(fim),
      local: e.local || "", descricao: e.descricao || "", cor: e.cor || primeiroCal,
    });
  }
  async function excluirDoDetalhe(oc, escopo) {
    const e = oc._base || oc;
    const recorrente = (e.recorrencia || "nao") !== "nao";
    const res = recorrente && escopo === "este" ? await excluirOcorrencia(e.id, ymd(oc.inicio)) : await excluir(e.id);
    if (!res?.error) setDetalhe(null);
    return res;
  }
  // Arrastar na Semana/Dia: remarca um evento que não se repete.
  async function moverEvento(oc, dDias, dMin) {
    const e = oc._base || oc;
    if ((e.recorrencia || "nao") !== "nao" || (!dDias && !dMin)) return;
    const desloc = dDias * DIA_MS + dMin * 60000;
    const inicio = e.inicio + desloc, fim = (e.fim ?? e.inicio + 3600000) + desloc;
    setPendentes((p) => ({ ...p, [e.id]: { inicio, fim } }));
    const res = await atualizar(e.id, {
      titulo: e.titulo, local: e.local, descricao: e.descricao, cor: e.cor,
      recorrencia: "nao", diaInteiro: false, inicio, fim,
    });
    if (res?.error) {
      setPendentes((p) => { const n = { ...p }; delete n[e.id]; return n; });
      alert("Não foi possível remarcar: " + (res.error.message || "erro"));
    }
  }
  function abrirDia(dia) { setCursor(startOfDay(dia)); setVista("dia"); }
  function exportar() {
    const lista = resultados ?? visiveis;
    const nome = resultados ? `busca-${termo.replace(/\s+/g, "-")}` : `${vista}-${ymd(rIni)}`;
    baixarICS(lista, nomeCal, `agenda-${nome}.ics`);
  }

  // Atalhos: N novo · T hoje · ←/→ navegar · A/D/S/M vistas · / buscar.
  useEffect(() => {
    const onKey = (ev) => {
      if (modal || detalhe || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const t = ev.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) {
        if (ev.key === "Escape" && t === buscaRef.current) { setBusca(""); t.blur(); }
        return;
      }
      const k = ev.key.toLowerCase();
      if (k === "/") { ev.preventDefault(); buscaRef.current?.focus(); }
      else if (k === "n") { ev.preventDefault(); novoEvento(cursor); }
      else if (k === "t") irHoje();
      else if (ev.key === "ArrowLeft") passo(-1);
      else if (ev.key === "ArrowRight") passo(1);
      else { const v = VISTAS.find(([, , atalho]) => atalho.toLowerCase() === k); if (v) setVista(v[0]); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Partes liberadas para o usuário (CONFIGURAÇÕES › Acessos).
  const { pode } = useAcesso();
  const verAgenda = pode("calendario.agenda");
  const aviso = emCurso || proximo;

  return (
    <div className="view-pad cal-wrap">
      {verAgenda && (
        <header className="cal-cab">
          <div className="cal-cab-txt">
            <span className="cal-eyebrow">Calendário{anoTitulo ? ` · ${anoTitulo}` : ""}</span>
            <h1 className="cal-titulo">{resultados ? `Busca: “${busca.trim()}”` : titulo}</h1>
            {aviso && !resultados && (
              <button type="button" className={`cal-proximo${emCurso ? " cal-proximo-agora" : ""}`} onClick={() => setDetalhe(aviso)}>
                <span className="cal-proximo-dot" style={{ background: estilo(aviso.cor).bg }} aria-hidden="true" />
                {emCurso ? "Agora" : `Próximo · ${hm(aviso.inicio)} (${relTempo(Math.max(1, Math.round((aviso.inicio - agora) / 60000)))})`}
                <b>{aviso.titulo}</b>
              </button>
            )}
          </div>
          <div className="cal-cab-acoes">
            <label className="cal-busca">
              <Search size={15} aria-hidden="true" />
              <input ref={buscaRef} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar eventos"
                aria-label="Buscar eventos (atalho /)" />
              {busca ? <button type="button" className="cal-busca-limpar" aria-label="Limpar busca" onClick={() => setBusca("")}><X size={14} /></button>
                : <kbd>/</kbd>}
            </label>
            <button className="btn btn-primary cal-novo" onClick={() => novoEvento(cursor)} title="Novo evento (N)"><Plus size={16} /> Novo evento</button>
          </div>
          <div className="cal-barra">
            <div className="cal-nav">
              <button className="btn btn-ghost btn-sm" onClick={irHoje} title="Hoje (T)">Hoje</button>
              <button className="icon-btn" onClick={() => passo(-1)} title="Anterior (←)" aria-label="Anterior"><ChevronLeft size={18} /></button>
              <button className="icon-btn" onClick={() => passo(1)} title="Próximo (→)" aria-label="Próximo"><ChevronRight size={18} /></button>
            </div>
            <div className="cal-vistas" role="tablist" aria-label="Visualização">
              {VISTAS.map(([id, rot, atalho]) => (
                <button key={id} role="tab" aria-selected={vista === id && !resultados}
                  className={`cal-vista${vista === id && !resultados ? " cal-vista-on" : ""}`}
                  onClick={() => { setVista(id); setBusca(""); }} title={`${rot} (${atalho})`}>{rot}</button>
              ))}
            </div>
            <button className="btn btn-ghost btn-sm cal-exportar" onClick={exportar}
              title="Baixar os eventos em tela como .ics (Outlook, Google Agenda, celular)"><Download size={15} /> Exportar</button>
          </div>
        </header>
      )}

      {verAgenda && erro && (
        <div className="lexor-aviso-erro">
          A agenda não pôde ser lida ou gravada. Rode o script
          <code> supabase_calendario.sql </code> no SQL Editor do Supabase para criar a tabela.
        </div>
      )}

      <div className={`cal-corpo${verAgenda ? "" : " cal-corpo-sem-agenda"}`}>
        <div className="cal-lateral">
          {verAgenda && <MiniCalendario cursor={cursor} hoje={hoje} eventos={filtrados}
            onEscolher={(d) => { setCursor(startOfDay(d)); setBusca(""); }} />}

          {verAgenda && <BarraCalendarios
            calendarios={calendarios} ocultos={ocultos} onToggle={toggleCal}
            onRenomear={renomearAgenda} onExcluir={excluirAgenda} onCriar={criarAgenda}
            onReordenar={reordenarAgendas} />}

          {pode("calendario.pendencias") && <ChecklistCard titulo="PENDÊNCIAS" lista="pendencias" tom="vermelho"
            itens={(checklists.itens || []).filter((i) => i.lista === "pendencias")}
            adicionar={checklists.adicionar} alternar={checklists.alternar}
            editar={checklists.editar} remover={checklists.remover} reordenar={checklists.reordenar} />}

          {pode("calendario.briefing") && <ChecklistCard titulo="ASSUNTOS BRIEFING" lista="briefing" tom="azul"
            itens={(checklists.itens || []).filter((i) => i.lista === "briefing")}
            adicionar={checklists.adicionar} alternar={checklists.alternar}
            editar={checklists.editar} remover={checklists.remover} reordenar={checklists.reordenar} />}
        </div>

        {verAgenda && <div className="cal-principal">
          {!carregado ? (
            <div className="loading-state">Carregando agenda…</div>
          ) : resultados ? (
            <VistaAgenda ocorrencias={resultados} hoje={hoje} estilo={estilo} nomeCal={nomeCal} aoAbrir={setDetalhe}
              vazio={`Nenhum evento encontrado para “${busca.trim()}”.`}
              cabecalho={`${resultados.length} ${resultados.length === 1 ? "evento encontrado" : "eventos encontrados"} · de um ano atrás a um ano à frente`} />
          ) : vista === "agenda" ? (
            <VistaAgenda ocorrencias={[...visiveis].sort((a, b) => a.inicio - b.inicio)} hoje={hoje} estilo={estilo}
              nomeCal={nomeCal} aoAbrir={setDetalhe} vazio={`Nenhum compromisso nos próximos ${agendaDias} dias.`}
              onMais={() => setAgendaDias((n) => n + 60)} />
          ) : vista === "mes" ? (
            <VistaMes cursor={cursor} hoje={hoje} eventos={visiveis} estilo={estilo}
              aoDia={abrirDia} aoNovo={novoEvento} aoEditar={setDetalhe} />
          ) : (
            <VistaTempo dias={vista === "semana" ? 7 : 1}
              inicio={vista === "semana" ? startOfWeek(cursor) : startOfDay(cursor)}
              hoje={hoje} agora={agora} eventos={visiveis} estilo={estilo}
              aoDia={abrirDia} aoNovoHora={novoEvento} aoEditar={setDetalhe} aoMover={moverEvento} />
          )}
          {carregado && !resultados && (
            <p className="cal-dica">
              Atalhos: <kbd>N</kbd> novo · <kbd>T</kbd> hoje · <kbd>←</kbd><kbd>→</kbd> navegar · <kbd>A</kbd> <kbd>D</kbd> <kbd>S</kbd> <kbd>M</kbd> vistas · <kbd>/</kbd> buscar
              {(vista === "semana" || vista === "dia") && " · arraste um evento para remarcá-lo"}
            </p>
          )}
        </div>}
      </div>

      {detalhe && (
        <EventoDetalhe oc={detalhe} estilo={estilo} nomeCal={nomeCal} onFechar={() => setDetalhe(null)}
          onEditar={() => editarEvento(detalhe)} onDuplicar={() => duplicarEvento(detalhe)}
          onExportar={() => baixarICS([detalhe], nomeCal, `evento-${ymd(detalhe.inicio)}.ics`)}
          onExcluir={(escopo) => excluirDoDetalhe(detalhe, escopo)} />
      )}

      {modal && (
        <ModalEvento
          estado={modal} calendarios={calendarios} estilo={estilo} nomeCal={nomeCal}
          onFechar={() => setModal(null)}
          onSalvar={async (e, dados, escopo) => {
            let res;
            if (!e.id) res = await inserir(montarPayload(dados));
            else if (e.recorrente && escopo === "este") res = await atualizarOcorrencia(e.baseId, e.ocData, montarPayload(dados));
            else if (e.recorrente) res = await atualizar(e.id, montarPayloadSerie(dados, e));
            else res = await atualizar(e.id, montarPayload(dados));
            if (!res?.error) setModal(null);
            return res;
          }}
          onExcluir={async (e, escopo) => {
            const res = (e.recorrente && escopo === "este")
              ? await excluirOcorrencia(e.baseId, e.ocData)
              : await excluir(e.id);
            if (!res?.error) setModal(null);
            return res;
          }}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------ Minicalendário
// Mês navegável na coluna lateral: um ponto marca os dias com compromisso;
// clicar num dia leva a vista atual até ele.
function MiniCalendario({ cursor, hoje, eventos, onEscolher }) {
  const [mes, setMes] = useState(() => startOfMonth(cursor));
  useEffect(() => { setMes(startOfMonth(cursor)); }, [cursor]);
  const ini = startOfWeek(mes);
  const dias = Array.from({ length: 42 }, (_, i) => addDays(ini, i));
  const comEvento = useMemo(() => {
    const s = new Set();
    for (const e of expandir(eventos, ini.getTime(), ini.getTime() + 42 * DIA_MS)) s.add(ymd(e.inicio));
    return s;
  }, [eventos, ini.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="cal-mini" aria-label="Minicalendário">
      <div className="cal-mini-cab">
        <span className="cal-mini-mes">{cap(MESES[mes.getMonth()])} {mes.getFullYear()}</span>
        <button type="button" className="icon-btn" aria-label="Mês anterior" onClick={() => setMes((m) => addMonths(m, -1))}><ChevronLeft size={16} /></button>
        <button type="button" className="icon-btn" aria-label="Próximo mês" onClick={() => setMes((m) => addMonths(m, 1))}><ChevronRight size={16} /></button>
      </div>
      <div className="cal-mini-grade">
        {SEMANA.map((s) => <span key={s} className="cal-mini-sem">{s.charAt(0)}</span>)}
        {dias.map((d) => {
          const cls = ["cal-mini-dia"];
          if (d.getMonth() !== mes.getMonth()) cls.push("cal-mini-fora");
          if (sameDay(d, hoje)) cls.push("cal-mini-hoje");
          if (sameDay(d, cursor)) cls.push("cal-mini-sel");
          return (
            <button key={d.getTime()} type="button" className={cls.join(" ")} onClick={() => onEscolher(d)}
              aria-label={`${d.getDate()} de ${MESES[d.getMonth()]}${comEvento.has(ymd(d)) ? " · com compromissos" : ""}`}>
              {d.getDate()}
              {comEvento.has(ymd(d)) && <span className="cal-mini-ponto" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ------------------------------------------------------------- Visão Agenda
// Lista por dia ("Hoje", "Amanhã"…): também usada para os resultados da busca.
function VistaAgenda({ ocorrencias, hoje, estilo, nomeCal, aoAbrir, onMais, vazio, cabecalho }) {
  const grupos = useMemo(() => {
    const m = new Map();
    for (const e of ocorrencias) {
      const k = ymd(e.inicio);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(e);
    }
    return [...m.entries()].map(([k, lista]) => ({ k, dia: startOfDay(lista[0].inicio), lista: lista.sort((a, b) => (b.diaInteiro - a.diaInteiro) || a.inicio - b.inicio) }));
  }, [ocorrencias]);
  const rotDia = (d) => {
    const dif = Math.round((startOfDay(d) - hoje) / DIA_MS);
    const base = `${SEMANA_LONGO[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}${d.getFullYear() !== hoje.getFullYear() ? ` de ${d.getFullYear()}` : ""}`;
    return dif === 0 ? ["Hoje", base] : dif === 1 ? ["Amanhã", base] : dif === -1 ? ["Ontem", base] : [cap(base), ""];
  };
  return (
    <div className="cal-agenda">
      {cabecalho && <p className="cal-agenda-info">{cabecalho}</p>}
      {grupos.length === 0 && <p className="cal-agenda-vazio">{vazio}</p>}
      {grupos.map(({ k, dia, lista }) => {
        const [r1, r2] = rotDia(dia);
        return (
          <section key={k} className={`cal-agenda-dia${sameDay(dia, hoje) ? " cal-agenda-hoje" : ""}`}>
            <h3 className="cal-agenda-data"><span className="cal-agenda-num">{dia.getDate()}</span>
              <span className="cal-agenda-rot"><b>{r1}</b>{r2 && <span>{r2}</span>}</span></h3>
            <ul className="cal-agenda-lista">
              {lista.map((e, i) => (
                <li key={`${(e._base || e).id}-${e.inicio}-${i}`}>
                  <button type="button" className="cal-agenda-item" onClick={() => aoAbrir(e)}>
                    <span className="cal-agenda-hora">{e.diaInteiro ? "Dia inteiro" : `${hm(e.inicio)} – ${hm(e.fim ?? e.inicio)}`}</span>
                    <span className="cal-agenda-cor" style={{ background: estilo(e.cor).bg }} aria-hidden="true" />
                    <span className="cal-agenda-txt">
                      <span className="cal-agenda-tit">{e.titulo}{(e.recorrencia || "nao") !== "nao" && <Repeat size={12} className="cal-agenda-rep" aria-label="Repete" />}</span>
                      <span className="cal-agenda-meta">{[e.local, nomeCal(e.cor)].filter(Boolean).join(" · ")}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {onMais && <button type="button" className="btn btn-ghost btn-sm cal-agenda-mais" onClick={onMais}>Mostrar mais 60 dias</button>}
    </div>
  );
}

// ------------------------------------------------- Cartão de resumo do evento
function EventoDetalhe({ oc, estilo, nomeCal, onFechar, onEditar, onDuplicar, onExportar, onExcluir }) {
  const e = oc._base || oc;
  const recorrente = (e.recorrencia || "nao") !== "nao";
  const [confirmar, setConfirmar] = useState(false);
  const [erro, setErro] = useState("");
  const d = new Date(oc.inicio);
  const quando = oc.diaInteiro
    ? `${cap(SEMANA_LONGO[d.getDay()])}, ${d.getDate()} de ${MESES[d.getMonth()]} · dia inteiro`
    : `${cap(SEMANA_LONGO[d.getDay()])}, ${d.getDate()} de ${MESES[d.getMonth()]} · ${hm(oc.inicio)} – ${hm(oc.fim ?? oc.inicio)}`;
  const rotRec = RECORRENCIAS.find(([id]) => id === e.recorrencia)?.[1];
  const excluirCom = async (escopo) => {
    const res = await onExcluir(escopo);
    if (res?.error) setErro("Não foi possível excluir: " + (res.error.message || "erro"));
  };
  return (
    <ModalFundo onFechar={onFechar}>
      <div className="modal-caixa cal-det" role="dialog" aria-label={`Evento: ${e.titulo}`}>
        <div className="cal-det-faixa" style={{ background: estilo(e.cor).bg }} aria-hidden="true" />
        <div className="cal-det-cab">
          <h2>{e.titulo}</h2>
          <button type="button" className="icon-btn" onClick={onFechar} aria-label="Fechar"><X size={18} /></button>
        </div>
        <ul className="cal-det-info">
          <li><Clock size={15} aria-hidden="true" /> {quando}</li>
          {recorrente && <li><Repeat size={15} aria-hidden="true" /> {rotRec}</li>}
          {e.local && <li><MapPin size={15} aria-hidden="true" /> {e.local}</li>}
          <li><span className="cal-det-dot" style={{ background: estilo(e.cor).bg }} aria-hidden="true" /> {nomeCal(e.cor)}</li>
          {e.descricao && <li className="cal-det-desc"><AlignLeft size={15} aria-hidden="true" /> <span>{e.descricao}</span></li>}
        </ul>
        {erro && <div className="alert alert-error">{erro}</div>}
        {confirmar ? (
          <div className="cal-det-acoes cal-det-confirma">
            <span>{recorrente ? "Excluir qual?" : "Excluir este evento?"}</span>
            {recorrente ? (
              <>
                <button type="button" className="btn btn-ghost btn-sm cal-excluir" onClick={() => excluirCom("este")}>Somente este</button>
                <button type="button" className="btn btn-ghost btn-sm cal-excluir" onClick={() => excluirCom("todos")}>Todos</button>
              </>
            ) : <button type="button" className="btn btn-ghost btn-sm cal-excluir" onClick={() => excluirCom("todos")}>Excluir</button>}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmar(false)}>Cancelar</button>
          </div>
        ) : (
          <div className="cal-det-acoes">
            <button type="button" className="btn btn-primary btn-sm" onClick={onEditar}><Pencil size={14} /> Editar</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onDuplicar}><Copy size={14} /> Duplicar</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onExportar} title="Baixar .ics (Outlook, Google Agenda, celular)"><Download size={14} /> Exportar</button>
            <button type="button" className="btn btn-ghost btn-sm cal-excluir" onClick={() => setConfirmar(true)}><Trash2 size={14} /> Excluir</button>
          </div>
        )}
      </div>
    </ModalFundo>
  );
}

function montarPayload(d) {
  const comum = { titulo: d.titulo, local: d.local, descricao: d.descricao, cor: d.cor, recorrencia: d.recorrencia || "nao" };
  if (d.diaInteiro) {
    return { ...comum, diaInteiro: true, inicio: combinar(d.dataInicio, "00:00"), fim: combinar(d.dataFim || d.dataInicio, "23:59") };
  }
  let ini = combinar(d.dataInicio, d.horaInicio);
  let fim = combinar(d.dataFim || d.dataInicio, d.horaFim || d.horaInicio);
  if (fim <= ini) fim = ini + 3600000;
  return { ...comum, diaInteiro: false, inicio: ini, fim };
}

// Editar a série INTEIRA a partir de uma ocorrência: aplica os campos do form,
// mas mantém a DATA de início/fim originais (a âncora da recorrência), para não
// apagar as ocorrências anteriores. O horário do dia, sim, é atualizado.
function montarPayloadSerie(d, estado) {
  const dataInicio = ymd(estado.baseInicio);
  const dataFim = ymd(estado.baseFim ?? estado.baseInicio);
  return montarPayload({ ...d, dataInicio, dataFim });
}

// ---------------------------------------------------- Barra de calendários
function BarraCalendarios({ calendarios, ocultos, onToggle, onRenomear, onExcluir, onCriar, onReordenar }) {
  const [editando, setEditando] = useState(null);
  const [rascunho, setRascunho] = useState("");
  const [criando, setCriando] = useState(false);
  const [novoNome, setNovoNome] = useState("");
  const [novaCor, setNovaCor] = useState(PALETA_NOVO[0]);
  const [arrastando, setArrastando] = useState(null); // id sendo arrastado
  const [alvo, setAlvo] = useState(null);             // id sob o cursor

  function criar() {
    if (!novoNome.trim()) return;
    onCriar?.({ nome: novoNome.trim(), cor: novaCor });
    setNovoNome(""); setNovaCor(PALETA_NOVO[0]); setCriando(false);
  }

  function soltar(alvoId) {
    const de = arrastando;
    setArrastando(null); setAlvo(null);
    if (!de || de === alvoId) return;
    const ids = calendarios.map((c) => c.id);
    const iDe = ids.indexOf(de), iAlvo = ids.indexOf(alvoId);
    if (iDe < 0 || iAlvo < 0) return;
    ids.splice(iAlvo, 0, ids.splice(iDe, 1)[0]);
    onReordenar?.(ids);
  }

  return (
    <aside className="cal-cals">
      <p className="cal-cals-tit">Meus calendários</p>
      <ul className="cal-cals-lista">
        {calendarios.map((c) => {
          const visivel = !ocultos.has(c.id);
          const arrastavel = editando !== c.id && !!onReordenar;
          return (
            <li key={c.id}
              className={`cal-cals-item${arrastando === c.id ? " cal-cals-arrastando" : ""}${alvo === c.id && arrastando && arrastando !== c.id ? " cal-cals-alvo" : ""}`}
              draggable={arrastavel}
              onDragStart={(e) => { if (!arrastavel) return; setArrastando(c.id); e.dataTransfer.effectAllowed = "move"; }}
              onDragEnd={() => { setArrastando(null); setAlvo(null); }}
              onDragOver={(e) => { if (arrastando) { e.preventDefault(); setAlvo(c.id); } }}
              onDrop={(e) => { e.preventDefault(); soltar(c.id); }}>
              {arrastavel && <span className="cal-cals-grip" title="Arraste para reordenar"><GripVertical size={13} /></span>}
              <label className="cal-cals-chk" style={{ "--cc": c.cor }}>
                <input type="checkbox" checked={visivel} onChange={() => onToggle(c.id)} />
                <span className="cal-cals-caixa" />
              </label>
              {editando === c.id ? (
                <input className="input cal-cals-input" autoFocus value={rascunho}
                  onChange={(e) => setRascunho(e.target.value)}
                  onBlur={() => { onRenomear?.(c.id, rascunho); setEditando(null); }}
                  onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEditando(null); }} />
              ) : (
                <>
                  <button className="cal-cals-nome" title="Renomear" onClick={() => { setEditando(c.id); setRascunho(c.nome); }}>
                    <span className="cal-cals-txt">{c.nome}</span>
                  </button>
                  <button className="icon-btn cal-cals-acao" title="Renomear" onClick={() => { setEditando(c.id); setRascunho(c.nome); }}><Pencil size={13} /></button>
                  <button className="icon-btn cal-cals-acao" title="Excluir calendário"
                    onClick={() => { if (confirm(`Excluir o calendário "${c.nome}"? Os eventos ficam sem calendário.`)) onExcluir?.(c.id); }}>
                    <Trash2 size={13} />
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>

      {criando ? (
        <div className="cal-cals-novo">
          <input className="input" autoFocus placeholder="Nome do calendário" value={novoNome}
            onChange={(e) => setNovoNome(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") criar(); if (e.key === "Escape") setCriando(false); }} />
          <div className="cal-cores cal-cores-novo">
            {PALETA_NOVO.map((hex) => (
              <button type="button" key={hex} className={`cal-cor ${novaCor === hex ? "cal-cor-on" : ""}`}
                style={{ background: hex }} onClick={() => setNovaCor(hex)} aria-label={hex} />
            ))}
          </div>
          <div className="cal-cals-novo-acoes">
            <button className="btn btn-ghost btn-sm" onClick={() => setCriando(false)}>Cancelar</button>
            <button className="btn btn-primary btn-sm" onClick={criar}><Check size={14} /> Criar</button>
          </div>
        </div>
      ) : (
        <button className="cal-cals-add" onClick={() => setCriando(true)}><Plus size={15} /> Novo calendário</button>
      )}
    </aside>
  );
}

// ------------------------------------------------------------- Visão de Mês
function VistaMes({ cursor, hoje, eventos, estilo, aoDia, aoNovo, aoEditar }) {
  const ini = startOfWeek(startOfMonth(cursor));
  const dias = Array.from({ length: 42 }, (_, i) => addDays(ini, i));
  const mesAtual = cursor.getMonth();
  const MAX = 3;
  return (
    <div className="cal-mes">
      <div className="cal-mes-cab">{SEMANA.map((s) => <div key={s} className="cal-mes-diasem">{s}</div>)}</div>
      <div className="cal-mes-grade">
        {dias.map((dia, i) => {
          const doDia = eventosDoDia(eventos, dia);
          const foraMes = dia.getMonth() !== mesAtual;
          const eHoje = sameDay(dia, hoje);
          return (
            <div key={i} className={`cal-cel ${foraMes ? "cal-cel-fora" : ""}`} onClick={() => aoNovo(dia)}>
              <button className={`cal-cel-num ${eHoje ? "cal-cel-hoje" : ""}`}
                onClick={(ev) => { ev.stopPropagation(); aoDia(dia); }}>{dia.getDate()}</button>
              <div className="cal-cel-evs">
                {doDia.slice(0, MAX).map((e, k) => {
                  const st = estilo(e.cor);
                  return (
                    <button key={k} className={`cal-ev ${e.diaInteiro ? "cal-ev-dia" : ""}`}
                      style={e.diaInteiro ? { background: st.bg, color: "#fff" } : { background: st.chip, borderLeft: `3px solid ${st.borda}` }}
                      title={e.titulo} onClick={(ev) => { ev.stopPropagation(); aoEditar(e); }}>
                      {!e.diaInteiro && <span className="cal-ev-hora">{hm(e.inicio)}</span>}
                      <span className="cal-ev-tit">{e.titulo}</span>
                    </button>
                  );
                })}
                {doDia.length > MAX && (
                  <button className="cal-ev-mais" onClick={(ev) => { ev.stopPropagation(); aoDia(dia); }}>+{doDia.length - MAX} mais</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------ Visão de Semana / Dia (tempo)
// Clique num horário vazio cria um evento (de meia em meia hora). Arrastar um
// evento que não se repete remarca-o (de 15 em 15 min; para os lados, de dia).
function VistaTempo({ dias, inicio, hoje, agora, eventos, estilo, aoDia, aoNovoHora, aoEditar, aoMover }) {
  const colDias = Array.from({ length: dias }, (_, i) => addDays(inicio, i));
  const scrollRef = useRef(null);
  const [arrasto, setArrasto] = useState(null); // { chave, dCol, dMin }
  const arrRef = useRef(null);
  // soltar um arrasto dispara um "click" no ancestral comum (a coluna): ignorá-lo
  const ignorarClique = useRef(false);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 7 * H_ALTURA - 12;
  }, [dias, inicio.getTime()]);
  const minutosAgora = (() => { const d = new Date(agora); return d.getHours() * 60 + d.getMinutes(); })();

  function iniciarArrasto(ev, e, chave) {
    if (ev.button !== 0) return;
    const col = ev.currentTarget.parentElement;
    arrRef.current = { e, chave, x0: ev.clientX, y0: ev.clientY, colW: col.getBoundingClientRect().width, movendo: false, dCol: 0, dMin: 0 };
    const mover = (m) => {
      const a = arrRef.current; if (!a) return;
      const dx = m.clientX - a.x0, dy = m.clientY - a.y0;
      if (!a.movendo && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      a.movendo = true;
      a.dCol = dias > 1 ? Math.round(dx / a.colW) : 0;
      a.dMin = Math.round((dy / H_ALTURA) * 60 / 15) * 15;
      setArrasto({ chave: a.chave, dCol: a.dCol, dMin: a.dMin });
    };
    const parar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", cancelar);
      const a = arrRef.current; arrRef.current = null; setArrasto(null);
      return a;
    };
    const soltar = () => {
      const a = parar();
      if (!a) return;
      if (!a.movendo) { aoEditar(a.e); return; }
      ignorarClique.current = true;
      setTimeout(() => { ignorarClique.current = false; }, 0);
      aoMover?.(a.e, a.dCol, a.dMin);
    };
    // o navegador assumiu o gesto (ex.: rolagem no celular): nada a remarcar
    const cancelar = () => { parar(); };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", cancelar);
  }

  return (
    <div className={`cal-tempo${dias === 1 ? " cal-tempo-1" : ""}`}>
      <div className="cal-tempo-cab">
        <div className="cal-tempo-gutter" />
        {colDias.map((dia, i) => {
          const eHoje = sameDay(dia, hoje);
          const daDia = eventosDoDia(eventos, dia).filter((e) => e.diaInteiro);
          const fds = dia.getDay() === 0 || dia.getDay() === 6;
          return (
            <div key={i} className={`cal-tempo-diacab${eHoje ? " cal-tempo-diacab-hoje" : ""}${fds ? " cal-fds" : ""}`}>
              <button className={`cal-tempo-diabtn ${eHoje ? "cal-cel-hoje" : ""}`} onClick={() => aoDia(dia)}>
                <span className="cal-tempo-sem">{SEMANA[dia.getDay()]}</span>
                <span className="cal-tempo-num">{dia.getDate()}</span>
              </button>
              <div className="cal-tempo-allday">
                {daDia.map((e, k) => (
                  <button key={k} className="cal-ev cal-ev-dia" style={{ background: estilo(e.cor).bg, color: "#fff" }}
                    title={e.titulo} onClick={() => { if (!ignorarClique.current) aoEditar(e); }}><span className="cal-ev-tit">{e.titulo}</span></button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className={`cal-tempo-corpo${arrasto ? " cal-arrastando" : ""}`} ref={scrollRef}>
        <div className="cal-tempo-grade" style={{ height: `${24 * H_ALTURA}px` }}>
          <div className="cal-tempo-horas">
            {HORAS.map((h) => (
              <div key={h} className="cal-tempo-hlinha" style={{ height: `${H_ALTURA}px` }}>
                <span className="cal-tempo-hrot">{h > 0 ? `${p2(h)}:00` : ""}</span>
              </div>
            ))}
          </div>
          {colDias.map((dia, i) => {
            const ini = startOfDay(dia).getTime();
            const fimDia = ini + 86400000;
            const timed = eventos.filter((e) => !e.diaInteiro && e.inicio != null && (e.fim ?? e.inicio) > ini && e.inicio < fimDia);
            const postos = layoutColunas(timed);
            const eHoje = sameDay(dia, hoje);
            const fds = dia.getDay() === 0 || dia.getDay() === 6;
            return (
              <div key={i} className={`cal-tempo-col${eHoje ? " cal-tempo-col-hoje" : ""}${fds ? " cal-fds" : ""}`}
                onClick={(ev) => {
                  if (ignorarClique.current) return;
                  const rect = ev.currentTarget.getBoundingClientRect();
                  const meias = Math.max(0, Math.min(47, Math.floor((ev.clientY - rect.top) / (H_ALTURA / 2))));
                  aoNovoHora(dia, Math.floor(meias / 2), (meias % 2) * 30);
                }}>
                {HORAS.map((h) => <div key={h} className="cal-tempo-cel" style={{ height: `${H_ALTURA}px` }} />)}
                {eHoje && <div className="cal-agora" style={{ top: `${(minutosAgora / 60) * H_ALTURA}px` }}><span className="cal-agora-bola" /></div>}
                {postos.map(({ e, col, cols }, k) => {
                  const s = Math.max(e.inicio, ini);
                  const f = Math.min(e.fim ?? (e.inicio + 3600000), fimDia);
                  const top = ((s - ini) / 60000 / 60) * H_ALTURA;
                  const alt = Math.max(22, ((f - s) / 60000 / 60) * H_ALTURA - 2);
                  const st = estilo(e.cor);
                  const chave = `${i}-${k}`;
                  const movel = (e.recorrencia || "nao") === "nao" && !!aoMover;
                  const emArrasto = arrasto?.chave === chave;
                  const desloc = emArrasto ? { transform: `translate(${arrasto.dCol * 100}%, ${(arrasto.dMin / 60) * H_ALTURA}px)` } : null;
                  const curto = alt < 40;
                  return (
                    <button key={k} className={`cal-ev-bloco${movel ? " cal-ev-movel" : ""}${emArrasto ? " cal-ev-arrasto" : ""}${curto ? " cal-ev-curto" : ""}`}
                      style={{ top: `${top}px`, height: `${alt}px`, left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)`,
                        background: st.chip, borderLeft: `3px solid ${st.borda}`, ...desloc }}
                      title={`${e.titulo}${movel ? " — arraste para remarcar" : ""}`}
                      onPointerDown={movel ? (ev) => { ev.stopPropagation(); iniciarArrasto(ev, e, chave); } : undefined}
                      onClick={(ev) => { ev.stopPropagation(); if (!movel && !ignorarClique.current) aoEditar(e); }}>
                      <span className="cal-ev-tit">{e.titulo}</span>
                      <span className="cal-ev-hora2">
                        {emArrasto && (arrasto.dMin || arrasto.dCol)
                          ? `${hm(e.inicio + arrasto.dMin * 60000)} · ${arrasto.dCol ? `${arrasto.dCol > 0 ? "+" : ""}${arrasto.dCol} d` : "mesmo dia"}`
                          : `${hm(e.inicio)}–${hm(e.fim ?? e.inicio)}`}
                        {!curto && e.local ? ` · ${e.local}` : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------ Seletor de calendário
function SeletorCalendario({ calendarios, valor, estilo, nomeCal, onChange }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e) => { if (ref.current && !ref.current.contains(e.target)) setAberto(false); };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);
  return (
    <div className={`cal-sel ${aberto ? "cal-sel-aberto" : ""}`} ref={ref}>
      <button type="button" className="input cal-sel-btn" onClick={() => setAberto((a) => !a)} aria-haspopup="listbox" aria-expanded={aberto}>
        <span className="cal-sel-dot" style={{ background: estilo(valor).bg }} />
        <span className="cal-sel-nome">{nomeCal(valor)}</span>
        <ChevronDown size={16} className="cal-sel-seta" />
      </button>
      {aberto && (
        <div className="cal-sel-menu" role="listbox">
          {calendarios.map((c) => (
            <button type="button" key={c.id} role="option" aria-selected={valor === c.id}
              className={`cal-sel-item ${valor === c.id ? "on" : ""}`}
              onClick={() => { onChange(c.id); setAberto(false); }}>
              <span className="cal-sel-dot" style={{ background: c.cor }} />
              <span className="cal-sel-nome">{c.nome}</span>
              {valor === c.id && <Check size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------- Modal de evento
function ModalEvento({ estado, calendarios, estilo, nomeCal, onFechar, onSalvar, onExcluir }) {
  const [f, setF] = useState(estado);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  // "este" = só esta ocorrência; "todos" = a série inteira (só p/ recorrentes).
  const [escopo, setEscopo] = useState("este");
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function salvar(ev) {
    ev.preventDefault();
    if (!f.titulo.trim()) { setErro("Dê um título ao evento."); return; }
    setSalvando(true);
    const res = await onSalvar(estado, f, escopo);
    setSalvando(false);
    if (res?.error) setErro("Não foi possível salvar: " + (res.error.message || "erro"));
  }

  return (
    <ModalFundo onFechar={onFechar}>
      <form className="modal-caixa cal-modal" onSubmit={salvar}>
        <div className="modal-cab">
          <h2>{estado.id ? "Editar evento" : "Novo evento"}</h2>
          <button type="button" className="icon-btn" onClick={onFechar}><X size={18} /></button>
        </div>

        <div className="modal-corpo cal-modal-corpo">
          <input className="input cal-modal-titulo" autoFocus placeholder="Adicionar título" value={f.titulo} onChange={set("titulo")} />

          <label className="cal-modal-switch">
            <input type="checkbox" checked={f.diaInteiro} onChange={(e) => setF((s) => ({ ...s, diaInteiro: e.target.checked }))} />
            <span>Dia inteiro</span>
          </label>

          <div className="cal-campo">
            <span className="cal-campo-rot"><Clock size={13} /> Início</span>
            <div className="cal-campo-lin">
              <input className="input cal-in-data" type="date" value={f.dataInicio} onChange={set("dataInicio")} />
              {!f.diaInteiro && <input className="input cal-in-hora" type="time" value={f.horaInicio} onChange={set("horaInicio")} />}
            </div>
          </div>

          <div className="cal-campo">
            <span className="cal-campo-rot">Término</span>
            <div className="cal-campo-lin">
              <input className="input cal-in-data" type="date" value={f.dataFim} onChange={set("dataFim")} />
              {!f.diaInteiro && <input className="input cal-in-hora" type="time" value={f.horaFim} onChange={set("horaFim")} />}
            </div>
          </div>

          <div className="cal-campo">
            <span className="cal-campo-rot"><Repeat size={13} /> Repetir</span>
            <select className="input" value={f.recorrencia} onChange={set("recorrencia")}>
              {RECORRENCIAS.map(([id, rot]) => <option key={id} value={id}>{rot}</option>)}
            </select>
          </div>

          {estado.recorrente && (
            <div className="cal-campo">
              <span className="cal-campo-rot"><Repeat size={13} /> Aplicar em</span>
              <div className="cal-escopo">
                <button type="button" className={`chip ${escopo === "este" ? "chip-active" : ""}`}
                  onClick={() => setEscopo("este")}>Somente este evento</button>
                <button type="button" className={`chip ${escopo === "todos" ? "chip-active" : ""}`}
                  onClick={() => setEscopo("todos")}>Todos os eventos</button>
              </div>
            </div>
          )}

          <div className="cal-campo">
            <span className="cal-campo-rot">Calendário</span>
            <SeletorCalendario calendarios={calendarios} valor={f.cor} estilo={estilo} nomeCal={nomeCal}
              onChange={(id) => setF((s) => ({ ...s, cor: id }))} />
          </div>

          <div className="cal-campo">
            <span className="cal-campo-rot"><MapPin size={13} /> Local</span>
            <input className="input" value={f.local} onChange={set("local")} placeholder="Opcional" />
          </div>

          <div className="cal-campo">
            <span className="cal-campo-rot"><AlignLeft size={13} /> Descrição</span>
            <textarea className="input textarea" rows={3} value={f.descricao} onChange={set("descricao")} placeholder="Opcional" />
          </div>

          {erro && <div className="alert alert-error">{erro}</div>}
        </div>

        <div className="modal-rodape">
          {estado.id
            ? <button type="button" className="btn btn-ghost cal-excluir" onClick={async () => {
                const res = await onExcluir(estado, escopo);
                if (res?.error) setErro("Não foi possível excluir: " + (res.error.message || "erro"));
              }}><Trash2 size={15} /> {estado.recorrente && escopo === "este" ? "Excluir este" : "Excluir"}</button>
            : <span />}
          <div className="cal-modal-acoes">
            <button type="button" className="btn btn-ghost" onClick={onFechar}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={salvando}><Save size={15} /> {salvando ? "Salvando…" : "Salvar"}</button>
          </div>
        </div>
      </form>
    </ModalFundo>
  );
}
