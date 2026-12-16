import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from "react";
import { Plus, LayoutDashboard, History, Check, X, LogOut, Settings, Gauge, FileText, Landmark, BookOpen, FileSignature, ScrollText, CalendarDays, Library, Compass, Home, FileSpreadsheet, ListChecks, TrendingUp, PanelLeftClose, PanelLeftOpen, MoreHorizontal } from "lucide-react";
import TourVirtual from "./components/TourVirtual.jsx";
import AtualizarDados from "./components/AtualizarDados.jsx";
import { AcessoContext, calcularAcesso, temAcesso } from "./acessos.js";
import { useCabecalhoAjustavel } from "./components/useCabecalhoAjustavel.js";
import { supabase } from "./lib/supabaseClient.js";
import { HISTORICO_DATA } from "./data/historico.js";
import { usePartidos } from "./components/usePartidos.js";
import { useUsuarios, nomePorEmail } from "./components/useUsuarios.js";
import { useObjetoEmendas } from "./components/useObjetoEmendas.js";
import { useProposicoes } from "./components/useProposicoes.js";
import { useCalendario } from "./components/useCalendario.js";
import { useChecklists } from "./components/useChecklists.js";
import ObjetoEmenda from "./components/ObjetoEmenda.jsx";
import bgImage from "./bg.jpg";
import brasao from "./brasao.png";
import Login from "./components/Login.jsx";
import Dashboard from "./components/Dashboard.jsx";
import NovoRegistro from "./components/NovoRegistro.jsx";
import Historico from "./components/Historico.jsx";
import { ASSUNTO_RENOMEADO } from "./constants.js";
import { SECOES as SECOES_LOA } from "./loa/secoes.js";
import Configuracoes from "./components/Configuracoes.jsx";
// A aba LEXOR carrega ~1.200 propostas; só é baixada quando o usuário a abre.
const Lexor = lazy(() => import("./components/Lexor.jsx"));
// A aba LOA embute (ao vivo) o app "Análise LOA"; só é montada quando aberta.
const Loa = lazy(() => import("./components/Loa.jsx"));
// A aba Cartilhas embute (ao vivo) o "Banco de Projetos de Emendas"; idem.
const Cartilhas = lazy(() => import("./components/Cartilhas.jsx"));
// A aba Proposições controla as proposições legislativas de interesse orçamentário.
const Proposicoes = lazy(() => import("./components/Proposicoes.jsx"));
// A aba Calendário: agenda compartilhada da A4.6 (estilo Google Agenda).
const Calendario = lazy(() => import("./components/Calendario.jsx"));
// Página Início: painel de abertura (números do LOA, agenda, pendências, contatos).
const Inicio = lazy(() => import("./components/Inicio.jsx"));
// A aba Conhecimento: base de referência (legislação do orçamento etc.).
const Conhecimento = lazy(() => import("./components/Conhecimento.jsx"));

// Converte uma linha da tabela "registros" (Supabase) para o formato interno
// enxuto usado pelos componentes (mesmas chaves do histórico da planilha).
function mapDbRow(row) {
  return {
    id: row.id,
    d: row.dia, m: row.mes, y: row.ano,
    f: row.funcao, n: row.nome, p: row.partido, uf: row.uf,
    role: row.papel, esp: row.espectro, assunto: ASSUNTO_RENOMEADO[row.assunto] || row.assunto,
    autor: row.autor, protocolo: row.protocolo,
    criadoEm: row.criado_em ? new Date(row.criado_em).getTime() : null,
  };
}

// Abas principais do aplicativo
const ABAS = [
  { id: "inicio", label: "Início", icon: Home },
  { id: "calendario", label: "Calendário", icon: CalendarDays },
  { id: "metricas", label: "Métricas", icon: Gauge },
  { id: "lexor", label: "LEXOR", icon: FileText },
  { id: "loa", label: "LOA", icon: Landmark },
  { id: "proposicoes", label: "Proposições", icon: ScrollText },
  { id: "cartilhas", label: "Cartilhas", icon: BookOpen },
  { id: "conhecimento", label: "Conhecimento", icon: Library },
  { id: "config", label: "Configurações", icon: Settings },
];

// Seções internas da aba MÉTRICAS
const NAV = [
  { id: "dashboard", label: "Painel", icon: LayoutDashboard },
  { id: "novo", label: "Lançar", icon: Plus },
  { id: "objeto", label: "Alteração emenda", icon: FileSignature },
  { id: "historico", label: "Histórico", icon: History },
];

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = carregando, null = deslogado
  const [aba, setAba] = useState("inicio"); // módulo inicial ao abrir o app
  const headerRef = useRef(null);
  const subnavRef = useRef(null);
  const [view, setView] = useState("dashboard");
  // Clique no Painel (nome, partido ou UF) → Histórico já filtrado.
  const [histFiltro, setHistFiltro] = useState(null);
  useEffect(() => { if (view !== "historico") setHistFiltro(null); }, [view]);
  const [tourAberto, setTourAberto] = useState(false);
  // Menu lateral (computador): expandido no Início e recolhido (só ícones) em
  // qualquer outro módulo, para dar espaço ao conteúdo. O botão "Recolher /
  // Expandir menu" vale enquanto se está no módulo; ao trocar, volta à regra.
  const [menuForcado, setMenuForcado] = useState(null);
  useEffect(() => { setMenuForcado(null); }, [aba]);
  const [maisAberto, setMaisAberto] = useState(false); // celular: painel "Mais"
  // Seção do LOA aberta (PLOA, Resultado LEXOR, Execução LOA): o LOA avisa.
  const [loaSecao, setLoaSecao] = useState(() => (typeof window !== "undefined" && window.__loaSecaoAtual) || null);
  useEffect(() => {
    const f = (ev) => setLoaSecao(ev.detail);
    window.addEventListener("loa:secao", f);
    return () => window.removeEventListener("loa:secao", f);
  }, []);
  const [objetoEditando, setObjetoEditando] = useState(null);
  const [novos, setNovos] = useState([]);
  const [loadedNovos, setLoadedNovos] = useState(false);
  const [toast, setToast] = useState(null);
  const [online, setOnline] = useState(true);

  const { partidos, mapaEspectro, carregado: partidosCarregados } = usePartidos(session);
  const { usuarios, carregado: usuariosCarregados } = useUsuarios(session);
  const objetoEmendas = useObjetoEmendas(session);
  const proposicoes = useProposicoes(session);
  const calendario = useCalendario(session);
  const checklists = useChecklists(session);

  const emailAtual = session?.user?.email || null;
  const autorAtual = nomePorEmail(usuarios, emailAtual);

  // Acesso do usuário logado aos módulos/abas (CONFIGURAÇÕES › Acessos).
  const acesso = useMemo(() => calcularAcesso(usuarios, emailAtual), [usuarios, emailAtual]);
  const abasVis = useMemo(() => ABAS.filter(a => temAcesso(acesso.pode, a.id)), [acesso]);
  const navVis = useMemo(() => NAV.filter(n => acesso.pode(`metricas.${n.id}`)), [acesso]);
  useEffect(() => {
    if (!usuariosCarregados || !abasVis.length) return;
    if (!abasVis.some(a => a.id === aba)) setAba(abasVis[0].id);
  }, [usuariosCarregados, abasVis, aba]);
  useEffect(() => {
    if (navVis.length && !navVis.some(n => n.id === view)) setView(navVis[0].id);
  }, [navVis, view]);

  // Mede a altura real das barras fixas e publica em --topbar-h / --subnav-h,
  // para que o conteúdo comece exatamente abaixo delas em qualquer tela.
  // A subnav some no celular (display:none), e aí sua altura medida é 0 — o
  // cálculo do padding se ajusta sozinho, sem media query.
  useEffect(() => {
    const raiz = document.documentElement;
    const aplicar = () => {
      // No computador o cabeçalho é o menu lateral: nada a reservar no topo.
      const lateral = window.matchMedia("(min-width: 860px)").matches;
      raiz.style.setProperty("--topbar-h", lateral ? "0px" : `${headerRef.current?.offsetHeight || 64}px`);
      raiz.style.setProperty("--subnav-h", `${subnavRef.current?.offsetHeight || 0}px`);
    };
    aplicar();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", aplicar);
      return () => window.removeEventListener("resize", aplicar);
    }
    const ro = new ResizeObserver(aplicar);
    if (headerRef.current) ro.observe(headerRef.current);
    if (subnavRef.current) ro.observe(subnavRef.current);
    return () => ro.disconnect();
  }, [session, aba]);

  // Cabeçalho: compacta ou quebra em duas linhas quando os botões não cabem.
  useCabecalhoAjustavel(headerRef, [session]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const carregarNovos = useCallback(async () => {
    const { data, error } = await supabase.from("registros").select("*").order("criado_em", { ascending: true });
    if (error) { setOnline(false); return; }
    setOnline(true);
    setNovos((data || []).map(mapDbRow));
    setLoadedNovos(true);
  }, []);

  useEffect(() => {
    if (!session) return;
    carregarNovos();
    const channel = supabase
      .channel("registros-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "registros" }, () => carregarNovos())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [session, carregarNovos]);

  const handleSaved = useCallback((row) => {
    setToast({ tipo: "ok", msg: `Contato registrado — protocolo ${row.protocolo}` });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const handleEditado = useCallback((row) => {
    setToast({ tipo: "ok", msg: `Lançamento ${row.protocolo || ""} atualizado` });
    setTimeout(() => setToast(null), 4000);
    carregarNovos();
  }, [carregarNovos]);

  const handleDelete = useCallback(async (id) => {
    const { error } = await supabase.from("registros").delete().eq("id", id);
    if (error) {
      setToast({ tipo: "erro", msg: "Não foi possível excluir." });
      setTimeout(() => setToast(null), 4000);
    }
  }, []);

  const editarObjeto = useCallback((registro) => {
    setObjetoEditando(registro);
    setView("objeto");
  }, []);

  const allRecords = useMemo(() => {
    const hist = HISTORICO_DATA.map(r => ({ ...r, origem: "historico" }));
    const nov = novos.map(r => ({ ...r, origem: "novo" }));
    return [...hist, ...nov];
  }, [novos]);

  const nextProtocolo = novos.length + 1;

  if (session === undefined) {
    return <div className="login-loading">Carregando…</div>;
  }
  if (session === null) {
    return <Login bgImage={bgImage} brasao={brasao} />;
  }

  const abaOk = abasVis.some(a => a.id === aba);
  const viewOk = navVis.some(n => n.id === view);

  const menuRail = menuForcado ?? (aba !== "inicio");
  // Seções do LOA como subitens do módulo no menu lateral (ordem do ciclo).
  const SUB_LOA = { ploa: ["PLOA", "PLOA", FileSpreadsheet], lexor: ["Resultado LEXOR", "LEXOR", ListChecks], execucao: ["Execução LOA", "Execução", TrendingUp] };
  const subLoa = ["ploa", "lexor", "execucao"]
    .map((id) => SECOES_LOA.find((x) => x.id === id))
    .filter((sec) => sec && temAcesso(acesso.pode, `loa.${sec.id}`));
  function irSecaoLoa(sec) {
    if (aba === "loa") { window.dispatchEvent(new CustomEvent("loa:ir-secao", { detail: sec.id })); return; }
    const u = new URL(window.location.href);
    const primeira = sec.subabas.find((x) => acesso.pode(`loa.${sec.id}.${x.id}`)) || sec.subabas[0];
    if (primeira.id !== "dashboard") u.searchParams.set("aba", primeira.id); else u.searchParams.delete("aba");
    window.history.replaceState(null, "", u);
    setLoaSecao(sec.id);
    setAba("loa");
  }
  const alternarMenu = () => setMenuForcado(!menuRail);
  // Celular: até 5 botões na barra inferior; com mais módulos, 4 + "Mais".
  // Os de uso diário vêm primeiro na barra; o resto fica em "Mais".
  const PRIORIDADE_CEL = ["inicio", "calendario", "metricas", "loa"];
  const abasCel = [...abasVis].sort((a, b) => {
    const ia = PRIORIDADE_CEL.indexOf(a.id), ib = PRIORIDADE_CEL.indexOf(b.id);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const modPrincipais = abasCel.length <= 5 ? abasCel : abasCel.slice(0, 4);
  const modMais = abasCel.length <= 5 ? [] : abasCel.slice(4);

  return (
    <AcessoContext.Provider value={acesso}>
    <div className={`app-shell${menuRail ? " shell-rail" : ""}`}>
      <div className="app-bg" style={{ backgroundImage: `url(${bgImage})` }} />

      <header className={`topbar${menuRail ? " tb-rail" : ""}`} ref={headerRef}>
        <div className="brand">
          <img src={brasao} className="brand-brasao" alt="Brasão da Assessoria Parlamentar do Gabinete do Comandante do Exército" />
          <div className="brand-text">
            <span className="brand-title">GESTÃO</span>
            <span className="brand-sub">A4.6 - Subassessoria de Orçamento</span>
          </div>
        </div>
        <div className="topbar-right">
          <nav className="abas" aria-label="Abas principais">
            {abasVis.map(a => (
              <button key={a.id} data-tour={a.id} className={`aba-btn ${aba === a.id ? "aba-btn-active" : ""}`}
                onClick={() => setAba(a.id)} title={menuRail ? a.label : undefined} aria-current={aba === a.id ? "page" : undefined}>
                <a.icon size={18} strokeWidth={1.75} /> <span className="aba-rot">{a.label}</span>
              </button>
            )).flatMap((btn, i) => abasVis[i].id !== "loa" || !subLoa.length ? [btn] : [btn,
              <div key="loa-subs" className="aba-subs" role="group" aria-label="Seções do LOA">
                {subLoa.map((sec) => {
                  const [rot, curto, Ic] = SUB_LOA[sec.id];
                  const ativa = aba === "loa" && loaSecao === sec.id;
                  return (
                    <button key={sec.id} className={`aba-sub${ativa ? " aba-sub-active" : ""}`} onClick={() => irSecaoLoa(sec)}
                      title={rot} aria-current={ativa ? "page" : undefined}>
                      <Ic size={15} strokeWidth={1.8} /> <span className="aba-sub-rot">{rot}</span>
                      <span className="aba-sub-curto" aria-hidden="true">{curto}</span>
                    </button>
                  );
                })}
              </div>])}
          </nav>
          <div className="topbar-acoes">
            {acesso.pode("recursos.atualizar") && <AtualizarDados />}
            <button className="logout-btn" data-tour="tour" onClick={() => setTourAberto(true)} title="Tour virtual: conheça os módulos do aplicativo">
              <Compass size={14} /> <span className="logout-txt">Tour</span>
            </button>
            <button className="logout-btn" onClick={() => supabase.auth.signOut()} title="Sair">
              <LogOut size={14} /> <span className="logout-txt">Sair</span>
            </button>
            <button className="logout-btn menu-toggle" onClick={alternarMenu}
              title={menuRail ? "Expandir menu" : "Recolher menu"} aria-label={menuRail ? "Expandir menu" : "Recolher menu"}>
              {menuRail ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
              <span className="logout-txt">Recolher menu</span>
            </button>
          </div>
        </div>
      </header>

      {aba === "metricas" && abaOk && (
        <nav className="subnav" ref={subnavRef} aria-label="Seções de Métricas">
          {navVis.map(n => (
            <button key={n.id} className={`subnav-btn ${view === n.id ? "subnav-btn-active" : ""}`} onClick={() => setView(n.id)}>
              <n.icon size={15} strokeWidth={1.75} /> {n.label}
            </button>
          ))}
        </nav>
      )}

      <main className={`main${aba === "loa" ? " main-loa" : aba === "cartilhas" ? " main-cartilhas" : ""}`}>
        {!usuariosCarregados ? (
          <div className="loading-state">Carregando…</div>
        ) : !abaOk ? (
          <div className="sem-acesso">
            <h2>Acesso não liberado</h2>
            <p>{acesso.semCadastro
              ? `O e-mail ${emailAtual} ainda não está cadastrado em Usuários.`
              : "Nenhum módulo está liberado para o seu usuário."}{" "}
              Peça ao administrador para liberar o acesso em CONFIGURAÇÕES › Geral › Acessos.</p>
          </div>
        ) : aba === "inicio" ? (
          <Suspense fallback={<div className="loading-state">Carregando…</div>}>
            <Inicio allRecords={allRecords} calendario={calendario} checklists={checklists}
              setAba={setAba} setView={setView} />
          </Suspense>
        ) : aba === "calendario" ? (
          <Suspense fallback={<div className="loading-state">Carregando agenda…</div>}>
            <Calendario eventos={calendario.eventos} calendarios={calendario.calendarios}
              inserir={calendario.inserir} atualizar={calendario.atualizar} excluir={calendario.excluir}
              excluirOcorrencia={calendario.excluirOcorrencia} atualizarOcorrencia={calendario.atualizarOcorrencia}
              criarAgenda={calendario.criarAgenda} renomearAgenda={calendario.renomearAgenda}
              excluirAgenda={calendario.excluirAgenda} reordenarAgendas={calendario.reordenarAgendas}
              checklists={checklists}
              carregado={calendario.carregado} erro={calendario.erro} />
          </Suspense>
        ) : aba === "loa" ? (
          <Suspense fallback={<div className="loading-state">Carregando Análise LOA…</div>}>
            <Loa />
          </Suspense>
        ) : aba === "cartilhas" ? (
          <Suspense fallback={<div className="loading-state">Carregando Cartilhas…</div>}>
            <Cartilhas />
          </Suspense>
        ) : aba === "conhecimento" ? (
          <Suspense fallback={<div className="loading-state">Carregando conhecimento…</div>}>
            <Conhecimento session={session} />
          </Suspense>
        ) : aba === "lexor" ? (
          <Suspense fallback={<div className="loading-state">Carregando propostas…</div>}>
            <Lexor />
          </Suspense>
        ) : aba === "proposicoes" ? (
          <Suspense fallback={<div className="loading-state">Carregando proposições…</div>}>
            <Proposicoes itens={proposicoes.itens} inserir={proposicoes.inserir}
              atualizar={proposicoes.atualizar} excluir={proposicoes.excluir} />
          </Suspense>
        ) : aba === "config" ? (
          !partidosCarregados || !usuariosCarregados
            ? <div className="loading-state">Carregando…</div>
            : <Configuracoes partidos={partidos} usuarios={usuarios} emailAtual={emailAtual} />
        ) : !loadedNovos || !partidosCarregados || !viewOk ? (
          <div className="loading-state">Carregando…</div>
        ) : view === "dashboard" ? (
          <Dashboard allRecords={allRecords} novos={novos} objetoEmendas={objetoEmendas.itens}
            onDetalhar={navVis.some(n => n.id === "historico") ? (f) => { setHistFiltro({ ...f, k: Date.now() }); setView("historico"); } : undefined}
            onNovo={navVis.some(n => n.id === "novo") ? () => setView("novo") : undefined}
            onEditarObjeto={editarObjeto} onExcluirObjeto={objetoEmendas.excluir} />
        ) : view === "novo" ? (
          <NovoRegistro onSaved={handleSaved} nextProtocolo={nextProtocolo} partidos={partidos} mapaEspectro={mapaEspectro} autorAtual={autorAtual} emailAtual={emailAtual} />
        ) : view === "objeto" ? (
          <ObjetoEmenda itens={objetoEmendas.itens} inserir={objetoEmendas.inserir}
            atualizar={objetoEmendas.atualizar} excluir={objetoEmendas.excluir}
            editando={objetoEditando} onEditar={editarObjeto} onCancelarEdicao={() => setObjetoEditando(null)}
            partidos={partidos} autorAtual={autorAtual} emailAtual={emailAtual} />
        ) : (
          <Historico key={histFiltro?.k || "hist"} filtroInicial={histFiltro} allRecords={allRecords} onDelete={handleDelete} onEditado={handleEditado}
            partidos={partidos} mapaEspectro={mapaEspectro} autorAtual={autorAtual} emailAtual={emailAtual} />
        )}
      </main>

      {/* Celular: navegação inferior pelos módulos (os quatro primeiros
          liberados + "Mais" com os demais). No computador fica o menu lateral. */}
      {abasVis.length > 0 && (
        <nav className="modnav" aria-label="Módulos">
          {modPrincipais.map(a => (
            <button key={a.id} data-tour={a.id} className={`modnav-btn ${aba === a.id ? "modnav-btn-active" : ""}`}
              onClick={() => { setAba(a.id); setMaisAberto(false); }} aria-current={aba === a.id ? "page" : undefined}>
              <a.icon size={20} strokeWidth={1.75} />
              <span>{a.label}</span>
            </button>
          ))}
          {modMais.length > 0 && (
            <button className={`modnav-btn ${modMais.some(a => a.id === aba) || maisAberto ? "modnav-btn-active" : ""}`}
              onClick={() => setMaisAberto(v => !v)} aria-expanded={maisAberto}>
              <MoreHorizontal size={20} strokeWidth={1.75} />
              <span>Mais</span>
            </button>
          )}
        </nav>
      )}
      {maisAberto && (
        <div className="mais-fundo" onClick={() => setMaisAberto(false)}>
          <div className="mais-painel" role="menu" aria-label="Mais módulos" onClick={e => e.stopPropagation()}>
            {modMais.map(a => (
              <button key={a.id} role="menuitem" data-tour={a.id} className={`mais-item ${aba === a.id ? "mais-item-active" : ""}`}
                onClick={() => { setAba(a.id); setMaisAberto(false); }}>
                <a.icon size={18} strokeWidth={1.75} /> {a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <TourVirtual pode={(id) => temAcesso(acesso.pode, id)} aberto={tourAberto} onFechar={() => setTourAberto(false)} setAba={setAba} setView={setView} />

      {toast && (
        <div className={`toast toast-${toast.tipo}`}>
          {toast.tipo === "ok" ? <Check size={15} /> : <X size={15} />} {toast.msg}
        </div>
      )}
      {!online && <div className="toast toast-erro">Sem conexão com o servidor — verifique sua internet.</div>}
    </div>
    </AcessoContext.Provider>
  );
}
