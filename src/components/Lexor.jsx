import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Search, ChevronLeft, ChevronRight, FileText, Printer, ArrowLeft,
  AlertTriangle, FileDown, Combine, RefreshCw, X,
} from "lucide-react";
import Espelho from "./Espelho.jsx";
import TabelaPropostas from "./TabelaPropostas.jsx";
import { supabase } from "../lib/supabaseClient.js";
import { useAcesso } from "../acessos.js";
import { PROPOSTAS_LEXOR, ACOES_LEXOR } from "../data/lexor.js";
import {
  moeda, valorTotal, exercicioDe, situacaoDe, SITUACOES,
  STATUS_LEXOR_PADRAO, STATUS_DESCONSIDERAR, STATUS_EXPORTADO, STATUS_LEXOR, chaveStatus, statusDaLinha,
} from "../lexorUtils.js";
import {
  podeJuntar, proximoNumero, montarConsolidada, autorSugerido, chaveLinha,
} from "../lexorConsolidar.js";
import { exportarWord } from "../lexorExport.js";
import { exportarTabelaLexorPdf } from "../lexorPdf.js";
import { casaDoParlamentar, ROTULO_CASA } from "../lexorCasas.js";
import { carregarIndiceCasa } from "../parlamentaresRoster.js";

const PAGE_SIZE = 30;

export default function Lexor() {
  const [busca, setBusca] = useState("");
  const [uf, setUf] = useState("Todas");
  const [acao, setAcao] = useState("Todas");
  const [cmdo, setCmdo] = useState("Todos");
  const [tipo, setTipo] = useState("Todos");
  const [situacao, setSituacao] = useState("Todas");
  const [casa, setCasa] = useState("Todas"); // 'Todas' | 'camara' | 'senado'
  const [indiceCasa, setIndiceCasa] = useState(null); // nome→casa das listas oficiais
  const [statusLexor, setStatusLexor] = useState({});   // { nr: 'Confeccionado' }
  const [salvando, setSalvando] = useState(null);
  const [erroStatus, setErroStatus] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [paginaDesc, setPaginaDesc] = useState(1);
  const [paginaExp, setPaginaExp] = useState(1);
  const [aba, setAba] = useState("afazer"); // afazer | consolidadas | exportadas | desconsideradas
  const [selecionadas, setSelecionadas] = useState(() => new Set());
  const [espelhosDe, setEspelhosDe] = useState(null); // array de propostas em exibição
  const [consolidadas, setConsolidadas] = useState([]);  // registros do Supabase
  const [erroJuntar, setErroJuntar] = useState("");
  const [atualiz, setAtualiz] = useState({ estado: "ocioso", msg: "" }); // botão "Atualizar dados"
  const podeAtualizar = useAcesso().pode("recursos.atualizar"); // CONFIGURAÇÕES › Acessos

  const atualizarDados = useCallback(async () => {
    setAtualiz({ estado: "carregando", msg: "" });
    try {
      const { error } = await supabase.functions.invoke("atualizar-lexor");
      if (error) throw error;
      setAtualiz({ estado: "ok", msg: "Reprocessamento iniciado. Em ~2 min recarregue a página para ver os dados atualizados." });
    } catch (e) {
      setAtualiz({ estado: "erro", msg: "Não foi possível iniciar a atualização: " + (e?.message || e) + " (verifique a função atualizar-lexor e o token no Supabase)." });
    }
  }, []);

  // exercício sugerido pela numeração das propostas, com ajuste manual
  const exercicioPadrao = useMemo(() => {
    const anos = PROPOSTAS_LEXOR.map(exercicioDe).filter(Boolean);
    return anos.length ? Math.max(...anos) : new Date().getFullYear() + 1;
  }, []);
  const [exercicio, setExercicio] = useState(exercicioPadrao);

  // Status da coluna LEXOR: carregado do Supabase e mantido em tempo real,
  // para que Maj Tiago, Maj Torres e ST Bacchiega vejam a mesma tramitação.
  useEffect(() => {
    let vivo = true;
    (async () => {
      const { data, error } = await supabase.from("lexor_status").select("nr,status");
      if (!vivo) return;
      if (error) { setErroStatus(true); return; }
      setStatusLexor(Object.fromEntries(data.map(r => [r.nr, r.status])));
    })();
    const canal = supabase
      .channel("lexor_status_stream")
      .on("postgres_changes", { event: "*", schema: "public", table: "lexor_status" }, payload => {
        const linha = payload.new || payload.old;
        if (!linha) return;
        setStatusLexor(prev => ({ ...prev, [linha.nr]: payload.new?.status || STATUS_LEXOR_PADRAO }));
      })
      .subscribe();
    return () => { vivo = false; supabase.removeChannel(canal); };
  }, []);

  // Muda o status só da linha editada (chaveStatus). Se o número tinha um
  // status gravado para todas as linhas (formato antigo, por nr), as outras
  // linhas do mesmo número ganham registro próprio com o status que já
  // tinham, para não mudarem junto.
  const mudarStatus = useCallback(async (p, novo) => {
    const chave = chaveStatus(p);
    const registros = { [chave]: novo };
    if (chave !== String(p.nr) && statusLexor[p.nr]) {
      for (const irma of PROPOSTAS_LEXOR) {
        const k = chaveStatus(irma);
        if (irma.nr === p.nr && k !== chave && !statusLexor[k]) registros[k] = statusLexor[p.nr];
      }
    }
    const anteriores = Object.fromEntries(Object.keys(registros).map(k => [k, statusLexor[k]]));
    setStatusLexor(prev => ({ ...prev, ...registros }));   // resposta imediata na tela
    setSalvando(chave);
    const { data: sessao } = await supabase.auth.getUser();
    const agora = new Date().toISOString();
    const { error } = await supabase.from("lexor_status").upsert(
      Object.entries(registros).map(([nr, status]) => ({
        nr, status, atualizado_por: sessao?.user?.email || null, atualizado_em: agora,
      })), { onConflict: "nr" });
    setSalvando(null);
    if (error) {
      setStatusLexor(prev => {   // desfaz se falhou
        const volta = { ...prev };
        for (const [k, v] of Object.entries(anteriores)) { if (v) volta[k] = v; else delete volta[k]; }
        return volta;
      });
      setErroStatus(true);
    }
  }, [statusLexor]);

  // Uma proposta marcada como "Desconsiderar" sai da tabela principal e passa
  // para o card das desconsideradas, no fim da página (só a linha marcada).
  const desconsiderada = useCallback(
    p => statusDaLinha(statusLexor, p) === STATUS_DESCONSIDERAR, [statusLexor]);

  // Filtros do módulo (busca, UF, ação, C Mil A, tipo, situação, casa), os
  // mesmos para a tabela principal e para todos os cards. Na consolidadora,
  // UF e C Mil A podem reunir vários valores ("PR/SC", "CMS / CMSE") e a busca
  // também procura nos números das propostas que ela reúne.
  const passaFiltro = useCallback(p => {
    const termo = busca.trim().toLowerCase();
    if (uf !== "Todas" && !String(p.uf || "").split("/").includes(uf)) return false;
    if (acao !== "Todas" && p.acao !== acao) return false;
    if (cmdo !== "Todos" && !String(p.cmdo || "").split(" / ").includes(cmdo)) return false;
    if (tipo !== "Todos" && p.tipo !== tipo) return false;
    if (situacao !== "Todas" && situacaoDe(p) !== situacao) return false;
    if (casa !== "Todas" && casaDoParlamentar(p, indiceCasa) !== casa) return false;
    if (!termo) return true;
    return [p.nr, p.beneficiario, p.cidade, p.objeto, p.proponente, p.parlamentar, p.acao,
      ...(p.itens || []).map(i => i.nr)]
      .some(c => (c || "").toString().toLowerCase().includes(termo));
  }, [busca, uf, acao, cmdo, tipo, situacao, casa, indiceCasa]);
  const filtroAtivo = !!busca.trim() || uf !== "Todas" || acao !== "Todas" || cmdo !== "Todos"
    || tipo !== "Todos" || situacao !== "Todas" || casa !== "Todas";
  const SEM_RESULTADO = "Nenhuma proposta encontrada com esses filtros.";
  const noFiltro = filtroAtivo ? " no filtro" : "";

  // Uma proposta marcada como "Exportado" passa para o card "Propostas
  // Exportadas", deixando na tabela de origem só o que ainda falta exportar.
  // Voltando para "Aguardando" ou "Confeccionado", ela retorna à origem.
  const exportada = useCallback(
    p => statusDaLinha(statusLexor, p) === STATUS_EXPORTADO, [statusLexor]);

  // Só aparecem as prospecções que estão na planilha atual. As linhas que
  // saíram dela (guardadas na memória, p.prospMemoria) continuam só quando já
  // estão "Exportado". Número que saiu inteiro da planilha mostra a linha sem
  // prospecção (p.baseMemoria), a menos que alguma linha dele esteja exportada.
  const visiveis = useMemo(() => {
    const comExportada = new Set();
    for (const p of PROPOSTAS_LEXOR)
      if (p.prospMemoria && exportada(p)) comExportada.add(p.nr);
    return PROPOSTAS_LEXOR.filter(p =>
      p.prospMemoria ? exportada(p) : p.baseMemoria ? !comExportada.has(p.nr) : true);
  }, [exportada]);

  // ---------------------------------------------- propostas consolidadoras
  useEffect(() => {
    let vivo = true;
    (async () => {
      const { data, error } = await supabase
        .from("lexor_consolidadas").select("*").order("nr");
      if (!vivo) return;
      if (error) { setErroStatus(true); return; }
      setConsolidadas(data || []);
    })();
    return () => { vivo = false; };
  }, []);

  const todasConsolidadas = useMemo(
    () => consolidadas.map(c => montarConsolidada(c)).filter(Boolean),
    [consolidadas]);

  const listaConsolidadas = useMemo(
    () => todasConsolidadas.filter(p => !desconsiderada(p) && !exportada(p) && passaFiltro(p)),
    [todasConsolidadas, desconsiderada, exportada, passaFiltro]);

  // Card das exportadas: propostas da planilha e consolidadoras juntas.
  const listaExportadas = useMemo(() => [
    ...visiveis.filter(p => exportada(p) && passaFiltro(p)),
    ...todasConsolidadas.filter(p => exportada(p) && passaFiltro(p)),
  ], [visiveis, todasConsolidadas, exportada, passaFiltro]);

  const totalPaginasExp = Math.max(1, Math.ceil(listaExportadas.length / PAGE_SIZE));
  const pageExp = listaExportadas.slice((paginaExp - 1) * PAGE_SIZE, paginaExp * PAGE_SIZE);

  // Card das desconsideradas: propostas da planilha e consolidadoras juntas,
  // na ordem em que aparecem na origem.
  const listaDesconsideradas = useMemo(() => [
    ...visiveis.filter(p => desconsiderada(p) && passaFiltro(p)),
    ...todasConsolidadas.filter(p => desconsiderada(p) && passaFiltro(p)),
  ], [visiveis, todasConsolidadas, desconsiderada, passaFiltro]);

  const totalPaginasDesc = Math.max(1, Math.ceil(listaDesconsideradas.length / PAGE_SIZE));
  const pageDesc = listaDesconsideradas.slice((paginaDesc - 1) * PAGE_SIZE, paginaDesc * PAGE_SIZE);

  // Identidade de seleção/linha: uid (a mesma proposta pode aparecer para
  // vários parlamentares, com o mesmo nr). Status/consolidadas seguem por nr.
  const chaveDe = p => p.uid || p.nr;

  async function juntarSelecionadas() {
    setErroJuntar("");
    const escolhidas = visiveis.filter(p => selecionadas.has(chaveDe(p)));
    const veredito = podeJuntar(escolhidas);
    if (!veredito.ok) { setErroJuntar(veredito.erro); return; }

    const nr = proximoNumero(consolidadas);
    const { parlamentar, partido } = autorSugerido(escolhidas);
    const { data: sessao } = await supabase.auth.getUser();
    const registro = {
      nr,
      acao: escolhidas[0].acao,
      // guarda a linha (autor) escolhida, para o espelho usar o Valor
      // Negociado daquele parlamentar
      propostas: escolhidas.map(chaveLinha),
      parlamentar, partido,
      criado_por: sessao?.user?.email || null,
    };
    setConsolidadas(prev => [...prev, registro]);   // resposta imediata na tela
    setSelecionadas(new Set());
    const { error } = await supabase.from("lexor_consolidadas").insert(registro);
    if (error) {
      setConsolidadas(prev => prev.filter(c => c.nr !== nr));
      setErroJuntar("Não foi possível salvar a proposta consolidadora. "
        + "Rode o script supabase_lexor_consolidadas.sql no Supabase.");
    }
  }

  async function excluirConsolidada(nr) {
    const anterior = consolidadas;
    setConsolidadas(prev => prev.filter(c => c.nr !== nr));
    const { error } = await supabase.from("lexor_consolidadas").delete().eq("nr", nr);
    if (error) setConsolidadas(anterior);
  }

  const mudarAutorConsolidada = useCallback((nr, parlamentar, partido) => {
    setConsolidadas(prev => prev.map(c => (c.nr === nr ? { ...c, parlamentar } : c)));
    clearTimeout(mudarAutorConsolidada.timer);
    // grava depois que o usuário para de digitar, para não bater no banco a cada tecla
    mudarAutorConsolidada.timer = setTimeout(() => {
      supabase.from("lexor_consolidadas").update({ parlamentar, partido }).eq("nr", nr);
    }, 600);
  }, []);

  // Classificação da casa (Deputado/Senador) pelas listas oficiais da Câmara e
  // do Senado, buscadas no navegador. Enquanto não chega (ou se falhar), o
  // filtro usa a reserva curada em lexorCasas.js.
  useEffect(() => {
    let vivo = true;
    carregarIndiceCasa().then((m) => { if (vivo) setIndiceCasa(m); }).catch(() => {});
    return () => { vivo = false; };
  }, []);

  const opcoes = useMemo(() => {
    const ufs = new Set(), acoes = new Set(), cmdos = new Set(), tipos = new Set();
    for (const p of visiveis) {
      if (p.uf) ufs.add(p.uf);
      if (p.acao) acoes.add(p.acao);
      if (p.cmdo) cmdos.add(p.cmdo);
      if (p.tipo) tipos.add(p.tipo);
    }
    return {
      ufs: [...ufs].sort(),
      acoes: [...acoes].sort(),
      cmdos: [...cmdos].sort(),
      tipos: [...tipos].sort(),
    };
  }, [visiveis]);

  const filtradas = useMemo(
    () => visiveis.filter(p => !desconsiderada(p) && !exportada(p) && passaFiltro(p)),
    [visiveis, desconsiderada, exportada, passaFiltro]);

  useEffect(() => { setPagina(1); setPaginaDesc(1); setPaginaExp(1); }, [busca, uf, acao, cmdo, tipo, situacao, casa]);
  // Cards que encolhem quando uma proposta volta à origem: não ficar numa
  // página que deixou de existir.
  useEffect(() => { if (paginaExp > totalPaginasExp) setPaginaExp(totalPaginasExp); }, [paginaExp, totalPaginasExp]);
  useEffect(() => { if (paginaDesc > totalPaginasDesc) setPaginaDesc(totalPaginasDesc); }, [paginaDesc, totalPaginasDesc]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / PAGE_SIZE));
  const pageItems = filtradas.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE);

  const somaFiltrada = useMemo(() => filtradas.reduce((s, p) => s + valorTotal(p), 0), [filtradas]);
  const prospectadas = useMemo(
    () => filtradas.filter(p => situacaoDe(p) === "prospectada").length, [filtradas]);

  // Andamento no LEXOR: todas as propostas (planilha + consolidadoras), por status.
  const andamento = useMemo(() => {
    const cont = Object.fromEntries(STATUS_LEXOR.map(s => [s, 0]));
    for (const p of [...visiveis, ...todasConsolidadas]) {
      const s = statusDaLinha(statusLexor, p);
      cont[s] = (cont[s] || 0) + 1;
    }
    const total = Object.values(cont).reduce((a, b) => a + b, 0);
    const base = total - (cont[STATUS_DESCONSIDERAR] || 0);
    return { partes: STATUS_LEXOR.map(s => [s, cont[s] || 0]), pctExportado: base ? (cont[STATUS_EXPORTADO] || 0) / base * 100 : 0 };
  }, [visiveis, todasConsolidadas, statusLexor]);

  // Valor das propostas selecionadas (em qualquer aba).
  const valorSelecionado = useMemo(() => {
    if (!selecionadas.size) return 0;
    const vistas = new Set();
    let soma = 0;
    for (const p of [...visiveis, ...todasConsolidadas]) {
      const k = chaveDe(p);
      if (selecionadas.has(k) && !vistas.has(k)) { vistas.add(k); soma += valorTotal(p); }
    }
    return soma;
  }, [selecionadas, visiveis, todasConsolidadas]); // eslint-disable-line react-hooks/exhaustive-deps

  function limparFiltros() {
    setBusca(""); setUf("Todas"); setAcao("Todas"); setCmdo("Todos"); setTipo("Todos"); setSituacao("Todas"); setCasa("Todas");
  }

  function exportarPdf() {
    const escopo = [];
    if (uf !== "Todas") escopo.push(`Estado: ${uf}`);
    if (tipo !== "Todos") escopo.push(`Tipo: ${tipo}`);
    if (acao !== "Todas") escopo.push(`Ação: ${acao}`);
    if (cmdo !== "Todos") escopo.push(`C Mil A: ${cmdo}`);
    if (casa !== "Todas") escopo.push(`Casa: ${ROTULO_CASA[casa]}`);
    if (busca.trim()) escopo.push(`Busca: “${busca.trim()}”`);
    exportarTabelaLexorPdf(filtradas, situacao, { escopo });
  }

  function alternar(id) {
    setSelecionadas(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  }

  function alternarPagina() {
    const todosNaPagina = pageItems.every(p => selecionadas.has(chaveDe(p)));
    setSelecionadas(prev => {
      const s = new Set(prev);
      for (const p of pageItems) todosNaPagina ? s.delete(chaveDe(p)) : s.add(chaveDe(p));
      return s;
    });
  }

  function abrirSelecionadas() {
    const lista = [...filtradas, ...todasConsolidadas, ...listaExportadas, ...listaDesconsideradas]
      .filter(p => selecionadas.has(chaveDe(p)));
    if (lista.length) setEspelhosDe(lista);
  }

  // ---------------------------------------------------------------- espelhos
  if (espelhosDe) {
    // No arquivo de um espelho só, inclui o parlamentar quando a proposta foi
    // prospectada para vários (mesmo nr) — assim cada espelho sai identificável.
    const slug = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
    const nomeArquivo = espelhosDe.length === 1
      ? `espelho-${espelhosDe[0].nr}${espelhosDe[0].parlamentar ? "-" + slug(espelhosDe[0].parlamentar) : ""}`
      : `espelhos-lexor-${exercicio}`;
    return (
      <div className="view-pad lexor-espelhos">
        <div className="espelho-barra no-print">
          <button className="btn btn-ghost btn-sm" onClick={() => setEspelhosDe(null)}>
            <ArrowLeft size={15} /> Voltar à lista
          </button>
          <span className="page-info">
            {espelhosDe.length === 1
              ? `Proposta ${espelhosDe[0].nr}`
              : `${espelhosDe.length} espelhos`} · exercício {exercicio}
          </span>
          <div className="espelho-barra-acoes">
            <button className="btn btn-ghost btn-sm" onClick={() => exportarWord(nomeArquivo)}>
              <FileDown size={15} /> Word
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={15} /> PDF
            </button>
          </div>
        </div>

        <div className="espelho-area">
          {espelhosDe.map(p => (
            <Espelho key={chaveDe(p)} proposta={p} exercicio={exercicio} />
          ))}
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------- lista
  const tabelaComum = {
    selecionadas, aoAlternar: alternar, aoAbrirEspelho: p => setEspelhosDe([p]),
    statusLexor, aoMudarStatus: mudarStatus, salvando, erroStatus,
  };
  const marcarTodos = (lista) => () => {
    const todos = lista.every(p => selecionadas.has(chaveDe(p)));
    setSelecionadas(prev => {
      const set = new Set(prev);
      for (const p of lista) todos ? set.delete(chaveDe(p)) : set.add(chaveDe(p));
      return set;
    });
  };
  const ABAS = [
    ["afazer", "A fazer", filtradas.length],
    ["consolidadas", "Consolidadoras", listaConsolidadas.length],
    ["exportadas", "Exportadas", listaExportadas.length],
    ["desconsideradas", "Desconsideradas", listaDesconsideradas.length],
  ];
  const paginacao = (pg, total, setPg, rotulo) => (
    <div className="pagination">
      <button className="icon-btn" disabled={pg <= 1} onClick={() => setPg(p => p - 1)} aria-label="Página anterior"><ChevronLeft size={16} /></button>
      <span className="page-info">Página {pg} de {total} · {rotulo}</span>
      <button className="icon-btn" disabled={pg >= total} onClick={() => setPg(p => p + 1)} aria-label="Próxima página"><ChevronRight size={16} /></button>
    </div>
  );

  return (
    <div className="view-pad view-pad-lexor lex-pagina">
      <header className="lex-cab">
        <div className="lex-cab-txt">
          <span className="lex-eyebrow">LEXOR · espelhos de emenda</span>
          <h1 className="page-title">Propostas de emenda</h1>
          <p className="page-sub">
            {visiveis.length.toLocaleString("pt-BR")} propostas do Controle_LEXOR. Selecione uma ou várias e gere os espelhos no formato oficial.
          </p>
        </div>
        {podeAtualizar && <button className="btn btn-ghost" onClick={atualizarDados} disabled={atualiz.estado === "carregando"}
          title="Reprocessa os dados a partir de Controle_LEXOR.xlsx e Prospecção de Propostas de Emendas.xlsx">
          <RefreshCw size={16} className={atualiz.estado === "carregando" ? "girando" : ""} />
          {atualiz.estado === "carregando" ? "Atualizando…" : "Atualizar dados"}
        </button>}
      </header>
      {atualiz.msg && (
        <div className={`alert ${atualiz.estado === "erro" ? "alert-error" : "alert-ok"} lexor-atualiz-msg`}>{atualiz.msg}</div>
      )}

      <section className="lex-kpis" aria-label="Indicadores">
        <div className="lex-kpi lex-kpi-destaque">
          <span className="lex-kpi-rot">Propostas no filtro</span>
          <span className="lex-kpi-val">{filtradas.length.toLocaleString("pt-BR")}</span>
          <span className="lex-kpi-nota">a fazer · de {visiveis.length.toLocaleString("pt-BR")} no total</span>
        </div>
        <div className="lex-kpi">
          <span className="lex-kpi-rot">Valor somado</span>
          <span className="lex-kpi-val lex-kpi-val-moeda">R$ {moeda(somaFiltrada)}</span>
          <span className="lex-kpi-nota">GND 3 + GND 4 · propostas a fazer no filtro</span>
        </div>
        <div className="lex-kpi">
          <span className="lex-kpi-rot">Prospectadas</span>
          <span className="lex-kpi-val">{prospectadas.toLocaleString("pt-BR")}</span>
          <span className="lex-kpi-nota">com parlamentar autor</span>
        </div>
        <div className="lex-kpi lex-andamento">
          <span className="lex-kpi-rot">Andamento no LEXOR</span>
          <span className="lex-kpi-val">{andamento.pctExportado.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%<small> exportado</small></span>
          <div className="lex-barra" role="img" aria-label={andamento.partes.map(([s, n]) => `${s}: ${n}`).join(", ")}>
            {andamento.partes.map(([s, n]) => n > 0 && (
              <i key={s} className={`lex-barra-${s.toLowerCase()}`} style={{ flexGrow: n }} title={`${s}: ${n}`} />
            ))}
          </div>
          <span className="lex-legenda">
            {andamento.partes.map(([s, n]) => (
              <span key={s}><i className={`lex-barra-${s.toLowerCase()}`} />{s} {n.toLocaleString("pt-BR")}</span>
            ))}
          </span>
        </div>
      </section>

      <section className="lex-filtros" aria-label="Filtros">
        <div className="search-box lex-busca">
          <Search size={15} className="search-icon" />
          <input className="input search-input" placeholder="Buscar por OM, cidade, objeto, autor ou nº…"
            value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar propostas" />
        </div>
        <select className={`input ${tipo === "Todos" ? "input-marca" : ""}`} aria-label="Tipo de emenda"
          value={tipo} onChange={e => setTipo(e.target.value)}>
          <option value="Todos">Tipo de Emenda</option>
          {opcoes.tipos.map(v => <option key={v}>{v}</option>)}
        </select>
        <select className={`input ${uf === "Todas" ? "input-marca" : ""}`} aria-label="Estado"
          value={uf} onChange={e => setUf(e.target.value)}>
          <option value="Todas">Estados</option>
          {opcoes.ufs.map(v => <option key={v}>{v}</option>)}
        </select>
        <select className={`input ${acao === "Todas" ? "input-marca" : ""}`} aria-label="Ação orçamentária"
          value={acao} onChange={e => setAcao(e.target.value)}>
          <option value="Todas">Ação Orçamentária</option>
          {opcoes.acoes.map(v => (
            <option key={v} value={v}>{v}{ACOES_LEXOR[v] ? "" : " (sem cadastro)"}</option>
          ))}
        </select>
        <select className={`input ${cmdo === "Todos" ? "input-marca" : ""}`} aria-label="C Mil A"
          value={cmdo} onChange={e => setCmdo(e.target.value)}>
          <option value="Todos">C Mil A</option>
          {opcoes.cmdos.map(v => <option key={v}>{v}</option>)}
        </select>
        <select className={`input ${casa === "Todas" ? "input-marca" : ""}`} aria-label="Casa"
          value={casa} onChange={e => setCasa(e.target.value)}>
          <option value="Todas">Casa</option>
          <option value="camara">Câmara de Deputados</option>
          <option value="senado">Senado Federal</option>
        </select>
        <div className="lex-situacoes" role="group" aria-label="Situação">
          {["Todas", "prospectada", "nao_prospectada", "pendencia"].map(chave => (
            <button key={chave} aria-pressed={situacao === chave}
              className={`lex-sit${situacao === chave ? " lex-sit-on" : ""}`}
              onClick={() => setSituacao(chave)}>
              {chave === "pendencia" && <AlertTriangle size={13} />}
              {chave === "Todas" ? "Todas" : SITUACOES[chave].rotulo}
            </button>
          ))}
        </div>
        {filtroAtivo && (
          <button className="lex-limpar" onClick={limparFiltros}><X size={14} /> Limpar filtros</button>
        )}
      </section>

      {erroJuntar && <div className="lexor-aviso-erro">{erroJuntar}</div>}
      {erroStatus && (
        <div className="lexor-aviso-erro">
          A coluna LEXOR não pôde ser lida ou gravada. Rode o script
          <code> supabase_lexor_status.sql </code> no SQL Editor do Supabase para criar a tabela.
        </div>
      )}

      <section className="lex-tabelas">
        <div className="lex-tabs-barra">
          <div className="lex-tabs" role="tablist" aria-label="Propostas por etapa">
            {ABAS.map(([id, rot, n]) => (
              <button key={id} role="tab" aria-selected={aba === id} className={`lex-tab${aba === id ? " lex-tab-on" : ""}`}
                onClick={() => setAba(id)}>
                {rot} <span className="lex-tab-n">{n.toLocaleString("pt-BR")}</span>
              </button>
            ))}
          </div>
          <div className="lex-ferramentas">
            <label className="lexor-exercicio">
              Exercício
              <input className="input" type="number" min="2020" max="2099" value={exercicio}
                onChange={e => setExercicio(Number(e.target.value))} />
            </label>
            <button className="btn btn-ghost btn-sm" disabled={filtradas.length === 0} onClick={exportarPdf}
              title="Exporta a tabela “A fazer” filtrada em PDF (paisagem), com o título conforme a situação selecionada">
              <FileDown size={15} /> Exportar PDF
            </button>
          </div>
        </div>

        {aba === "afazer" && (
          <>
            <TabelaPropostas {...tabelaComum} itens={pageItems} aoAlternarTodos={alternarPagina} />
            {paginacao(pagina, totalPaginas, setPagina, `${filtradas.length.toLocaleString("pt-BR")} propostas`)}
          </>
        )}
        {aba === "consolidadas" && (
          <>
            <p className="lex-tab-desc">
              {listaConsolidadas.length === 0
                ? (filtroAtivo ? "Nenhuma no filtro." : "Nenhuma criada até agora.")
                : `${listaConsolidadas.length} proposta(s)${noFiltro} reunindo várias emendas num só espelho.`}
            </p>
            <TabelaPropostas {...tabelaComum} consolidadora itens={listaConsolidadas}
              aoAlternarTodos={marcarTodos(listaConsolidadas)}
              aoMudarAutor={mudarAutorConsolidada} aoExcluir={excluirConsolidada}
              vazio={filtroAtivo ? SEM_RESULTADO : "Selecione duas ou mais propostas da mesma ação e use “Juntar propostas”."} />
          </>
        )}
        {aba === "exportadas" && (
          <>
            <p className="lex-tab-desc">
              {listaExportadas.length === 0
                ? (filtroAtivo ? "Nenhuma no filtro." : "Nenhuma proposta exportada.")
                : `${listaExportadas.length} proposta(s)${noFiltro} já exportada(s) para o LEXOR.`}
            </p>
            <TabelaPropostas {...tabelaComum} consolidadora itens={pageExp}
              aoAlternarTodos={marcarTodos(pageExp)}
              aoMudarAutor={mudarAutorConsolidada} aoExcluir={excluirConsolidada}
              vazio={filtroAtivo ? SEM_RESULTADO : "Marque uma proposta como “Exportado” na coluna LEXOR para movê-la para cá."} />
            {listaExportadas.length > PAGE_SIZE && paginacao(paginaExp, totalPaginasExp, setPaginaExp, `${listaExportadas.length} exportadas`)}
          </>
        )}
        {aba === "desconsideradas" && (
          <>
            <p className="lex-tab-desc">
              {listaDesconsideradas.length === 0
                ? (filtroAtivo ? "Nenhuma no filtro." : "Nenhuma proposta marcada.")
                : `${listaDesconsideradas.length} proposta(s)${noFiltro} fora do lançamento no LEXOR.`}
            </p>
            <TabelaPropostas {...tabelaComum} consolidadora itens={pageDesc}
              aoAlternarTodos={marcarTodos(pageDesc)}
              aoMudarAutor={mudarAutorConsolidada} aoExcluir={excluirConsolidada}
              vazio={filtroAtivo ? SEM_RESULTADO : "Marque uma proposta como “Desconsiderar” na coluna LEXOR para movê-la para cá."} />
            {listaDesconsideradas.length > PAGE_SIZE && paginacao(paginaDesc, totalPaginasDesc, setPaginaDesc, `${listaDesconsideradas.length} desconsideradas`)}
          </>
        )}
      </section>

      {/* Barra de seleção: aparece ao marcar propostas, em qualquer aba. */}
      {selecionadas.size > 0 && (
        <div className="lex-selecao" role="region" aria-label="Propostas selecionadas">
          <span className="lex-selecao-n"><b>{selecionadas.size}</b> selecionada{selecionadas.size > 1 ? "s" : ""}</span>
          <span className="lex-selecao-valor">R$ {moeda(valorSelecionado)}</span>
          <div className="lex-selecao-acoes">
            <button className="btn btn-primary btn-sm" onClick={abrirSelecionadas}><FileText size={15} /> Gerar espelhos</button>
            <button className="btn btn-ghost btn-sm" disabled={selecionadas.size < 2} onClick={juntarSelecionadas}
              title="Reúne as propostas selecionadas num único espelho (mesma ação orçamentária)">
              <Combine size={15} /> Juntar propostas
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setSelecionadas(new Set())}><X size={15} /> Limpar</button>
          </div>
        </div>
      )}
    </div>
  );
}
