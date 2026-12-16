import { useState, useMemo, useEffect } from "react";
import {
  Search, Plus, Pencil, Trash2, X, ExternalLink, RefreshCw, Save, FileDown, LayoutGrid, Rows3,
} from "lucide-react";
import { exportarInfografico } from "../proposicaoInfografico.js";
import { ModalFundo } from "./UI.jsx";
import { Field } from "./UI.jsx";
import {
  STATUS, STATUS_ORDEM, statusInfo, TIPOS, CASAS, rotuloCasa,
  normalizarProposicao, normalizarAutor,
} from "../proposicoes.js";
import { lerTramitacao, podeAtualizar } from "../tramitacao.js";
import { msgErroSalvar } from "../helpers.js";

const VAZIO = {
  proposicao: "", tipo: "PL", casa: "CD", status: "normal", autor: "", relator: "", assessor: "",
  link: "", ementa: "", impacto: "", tramitacao: "", atuacao: "", percepcao: "",
};

const PAGINA = 10; // proposições exibidas por vez ("Mostrar +")

// Status de proposições ENCERRADAS: saem da tabela principal (em tramitação) e
// vão para o card separado, mantendo o foco no que ainda tramita.
const ENCERRADAS = new Set(["arquivada", "concluida"]);

export default function Proposicoes({ itens = [], inserir, atualizar, excluir }) {
  const [busca, setBusca] = useState("");
  const [fTipo, setFTipo] = useState("Todos");
  const [fCasa, setFCasa] = useState("Todas");
  const [fStatus, setFStatus] = useState("Todos");
  const [fAssessor, setFAssessor] = useState("Todos");
  const [edit, setEdit] = useState(null); // registro em edição/criação
  const [visiveis, setVisiveis] = useState(PAGINA);
  const [visiveisEnc, setVisiveisEnc] = useState(PAGINA); // aba das encerradas
  const [aba, setAba] = useState("tramitacao"); // tramitacao | encerradas
  // Modo de exibição (cartões ou tabela), lembrado neste navegador.
  const [modo, setModo] = useState(() => { try { return localStorage.getItem("prop.modo") || "cartoes"; } catch { return "cartoes"; } });
  const mudarModo = (m) => { setModo(m); try { localStorage.setItem("prop.modo", m); } catch { /* sem armazenamento */ } };

  const opcoes = useMemo(() => {
    const tipos = new Set(TIPOS), assessores = new Set();
    for (const p of itens) { if (p.tipo) tipos.add(p.tipo); if (p.assessor) assessores.add(p.assessor); }
    return { tipos: [...tipos].sort(), assessores: [...assessores].sort() };
  }, [itens]);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return itens.filter((p) => {
      if (fTipo !== "Todos" && p.tipo !== fTipo) return false;
      if (fCasa !== "Todas" && p.casa !== fCasa) return false;
      if (fStatus !== "Todos" && p.status !== fStatus) return false;
      if (fAssessor !== "Todos" && p.assessor !== fAssessor) return false;
      if (!termo) return true;
      return [p.proposicao, p.tipo, p.ementa, p.autor, p.assessor, p.tramitacao, p.percepcao]
        .some((c) => (c || "").toLowerCase().includes(termo));
    });
  }, [itens, busca, fTipo, fCasa, fStatus, fAssessor]);

  // Separa o recorte filtrado: em tramitação (tabela principal) × encerradas
  // (Arquivada/Concluída — card de baixo).
  const emTramitacao = useMemo(() => filtradas.filter((p) => !ENCERRADAS.has(p.status)), [filtradas]);
  const encerradas = useMemo(() => filtradas.filter((p) => ENCERRADAS.has(p.status)), [filtradas]);

  // Volta a 10 sempre que o recorte muda.
  useEffect(() => { setVisiveis(PAGINA); setVisiveisEnc(PAGINA); }, [busca, fTipo, fCasa, fStatus, fAssessor]);
  const mostradas = emTramitacao.slice(0, visiveis);
  const mostradasEnc = encerradas.slice(0, visiveisEnc);

  const porStatus = useMemo(() => {
    const m = {}; for (const s of STATUS_ORDEM) m[s] = 0;
    for (const p of itens) m[p.status] = (m[p.status] || 0) + 1;
    return m;
  }, [itens]);

  const filtroAtivo = !!busca.trim() || fTipo !== "Todos" || fCasa !== "Todas" || fStatus !== "Todos" || fAssessor !== "Todos";
  function limparFiltros() { setBusca(""); setFTipo("Todos"); setFCasa("Todas"); setFStatus("Todos"); setFAssessor("Todos"); }
  // Quadro de status: clicar filtra (e abre a aba certa); clicar de novo desfaz.
  function escolherStatus(s) {
    if (fStatus === s) { setFStatus("Todos"); return; }
    setFStatus(s);
    setAba(ENCERRADAS.has(s) ? "encerradas" : "tramitacao");
  }
  const lista = aba === "encerradas" ? encerradas : emTramitacao;
  const mostradasAba = aba === "encerradas" ? mostradasEnc : mostradas;
  const visAba = aba === "encerradas" ? visiveisEnc : visiveis;
  const setVisAba = aba === "encerradas" ? setVisiveisEnc : setVisiveis;
  const vazioAba = aba === "encerradas" ? "Nenhuma proposição arquivada ou concluída no filtro." : "Nenhuma proposição em tramitação para os filtros aplicados.";
  const excluirConfirmando = (p) => { if (confirm(`Excluir a proposição ${p.proposicao}?`)) excluir(p.id); };

  return (
    <div className="view-pad view-pad-lexor prop-pagina">
      <header className="prop-cab">
        <div className="prop-cab-txt">
          <span className="prop-eyebrow">Proposições · interesse orçamentário do Exército</span>
          <h1 className="page-title">Proposições legislativas</h1>
          <p className="page-sub">{itens.length.toLocaleString("pt-BR")} proposições no controle · {porStatus.atencao || 0} em atenção</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEdit({ ...VAZIO })}>
          <Plus size={16} /> Nova proposição
        </button>
      </header>

      <section className="prop-quadro" aria-label="Proposições por status (clique para filtrar)">
        {STATUS_ORDEM.map((s) => (
          <button key={s} type="button" className={`prop-status-card${fStatus === s ? " ativo" : ""}`}
            style={{ "--sc": STATUS[s].cor }} aria-pressed={fStatus === s} title={STATUS[s].legenda}
            onClick={() => escolherStatus(s)}>
            <span className="prop-status-rot"><span className="prop-bolinha" style={{ background: STATUS[s].cor }} />{STATUS[s].rotulo}</span>
            <span className="prop-status-n">{(porStatus[s] || 0).toLocaleString("pt-BR")}</span>
            <span className="prop-status-leg">{STATUS[s].legenda}</span>
          </button>
        ))}
      </section>

      <section className="prop-filtros" aria-label="Filtros">
        <div className="search-box prop-busca">
          <Search size={15} className="search-icon" />
          <input className="input search-input" placeholder="Buscar por nº, ementa, autor, tramitação…" aria-label="Buscar proposições"
            value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <select className={`input ${fTipo === "Todos" ? "input-marca" : ""}`} aria-label="Tipo" value={fTipo} onChange={(e) => setFTipo(e.target.value)}>
          <option value="Todos">Tipo</option>
          {opcoes.tipos.map((v) => <option key={v}>{v}</option>)}
        </select>
        <select className={`input ${fCasa === "Todas" ? "input-marca" : ""}`} aria-label="Casa" value={fCasa} onChange={(e) => setFCasa(e.target.value)}>
          <option value="Todas">Casa</option>
          {CASAS.map((c) => <option key={c.id} value={c.id}>{c.rotulo}</option>)}
        </select>
        <select className={`input ${fStatus === "Todos" ? "input-marca" : ""}`} aria-label="Status" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
          <option value="Todos">Status</option>
          {STATUS_ORDEM.map((s) => <option key={s} value={s}>{STATUS[s].rotulo}</option>)}
        </select>
        <select className={`input ${fAssessor === "Todos" ? "input-marca" : ""}`} aria-label="Assessor" value={fAssessor} onChange={(e) => setFAssessor(e.target.value)}>
          <option value="Todos">Assessor</option>
          {opcoes.assessores.map((v) => <option key={v}>{v}</option>)}
        </select>
        {filtroAtivo && <button className="prop-limpar" onClick={limparFiltros}><X size={14} /> Limpar filtros</button>}
      </section>

      <section className="prop-lista">
        <div className="prop-tabs-barra">
          <div className="prop-tabs" role="tablist" aria-label="Proposições">
            {[["tramitacao", "Em tramitação", emTramitacao.length], ["encerradas", "Arquivadas e concluídas", encerradas.length]].map(([id, rot, n]) => (
              <button key={id} role="tab" aria-selected={aba === id} className={`prop-tab${aba === id ? " ativo" : ""}`} onClick={() => setAba(id)}>
                {rot} <span className="prop-tab-n">{n.toLocaleString("pt-BR")}</span>
              </button>
            ))}
          </div>
          <div className="prop-modos" role="group" aria-label="Modo de exibição">
            <button type="button" className={`prop-modo${modo === "cartoes" ? " ativo" : ""}`} aria-pressed={modo === "cartoes"} onClick={() => mudarModo("cartoes")}>
              <LayoutGrid size={15} /> Cartões
            </button>
            <button type="button" className={`prop-modo${modo === "tabela" ? " ativo" : ""}`} aria-pressed={modo === "tabela"} onClick={() => mudarModo("tabela")}>
              <Rows3 size={15} /> Tabela
            </button>
          </div>
        </div>

        {modo === "tabela" ? (
          <TabelaProposicoes linhas={mostradasAba} vazioTexto={vazioAba} onEditar={(p) => setEdit(p)} onExcluir={excluir} />
        ) : (
          <CartoesProposicoes linhas={mostradasAba} vazioTexto={vazioAba} onEditar={(p) => setEdit(p)} onExcluir={excluirConfirmando} />
        )}

        <div className="prop-mostrar">
          <span className="page-info">Mostrando {mostradasAba.length} de {lista.length.toLocaleString("pt-BR")}</span>
          {visAba < lista.length && (
            <button className="btn btn-ghost btn-sm" onClick={() => setVisAba((v) => v + PAGINA)}>
              Mostrar + {Math.min(PAGINA, lista.length - visAba)}
            </button>
          )}
        </div>
      </section>

      {edit && (
        <ModalProposicao registro={edit} onFechar={() => setEdit(null)}
          inserir={inserir} atualizar={atualizar} />
      )}
    </div>
  );
}

// Visão em cartões: lê melhor que a tabela e mostra também impacto e percepção.
function CartoesProposicoes({ linhas, vazioTexto, onEditar, onExcluir }) {
  if (!linhas.length) return <p className="prop-vazio">{vazioTexto}</p>;
  return (
    <div className="prop-cartoes">
      {linhas.map((p) => {
        const si = statusInfo(p.status);
        return (
          <article key={p.id} className="prop-cartao" style={{ "--sc": si.cor }}>
            <div className="prop-cartao-cab">
              <div className="prop-cartao-id">
                {p.link
                  ? <a href={p.link} target="_blank" rel="noreferrer" className="prop-cartao-nr">{p.tipo} {p.proposicao} <ExternalLink size={13} /></a>
                  : <span className="prop-cartao-nr">{p.tipo} {p.proposicao}</span>}
                <span className="prop-cartao-casa" title={rotuloCasa(p.casa)}>{rotuloCasa(p.casa)}</span>
              </div>
              <span className="prop-chip" style={{ color: si.cor, borderColor: si.cor }}>{si.rotulo}</span>
            </div>
            {p.ementa && <p className="prop-cartao-ementa" title={p.ementa}>{p.ementa}</p>}
            {p.tramitacao && (
              <div className="prop-cartao-bloco">
                <span className="prop-cartao-rot">Tramitação</span>
                <p className="lc lc-3" title={p.tramitacao}>{p.tramitacao}</p>
              </div>
            )}
            {p.impacto && (
              <div className="prop-cartao-bloco">
                <span className="prop-cartao-rot">Impacto</span>
                <p className="lc lc-2" title={p.impacto}>{p.impacto}</p>
              </div>
            )}
            {p.percepcao && (
              <div className="prop-cartao-bloco">
                <span className="prop-cartao-rot">Percepção</span>
                <p className="lc lc-2" title={p.percepcao}>{p.percepcao}</p>
              </div>
            )}
            <dl className="prop-cartao-meta">
              <div><dt>Autor</dt><dd title={p.autor}>{p.autor || "—"}</dd></div>
              <div><dt>Relator</dt><dd title={p.relator}>{p.relator || "—"}</dd></div>
              <div><dt>Assessor</dt><dd>{p.assessor || "—"}</dd></div>
            </dl>
            <div className="prop-cartao-acoes">
              <button className="btn btn-ghost btn-sm" onClick={() => onEditar(p)}><Pencil size={14} /> Editar</button>
              <button className="btn btn-ghost btn-sm" onClick={() => exportarInfografico(p)} title="Exportar infográfico (PDF)"><FileDown size={14} /> Infográfico</button>
              <button className="icon-btn prop-excluir" title="Excluir" aria-label={`Excluir ${p.proposicao}`} onClick={() => onExcluir(p)}><Trash2 size={16} /></button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

// Tabela de proposições (mesmo layout para a lista em tramitação e para o card
// das arquivadas/concluídas). Recebe as linhas já paginadas.
function TabelaProposicoes({ linhas, vazioTexto, onEditar, onExcluir }) {
  return (
    <div className="table-wrap">
      <table className="tbl tbl-prop">
        <colgroup>
          <col className="c-prop" /><col className="c-tipo" /><col className="c-casa" />
          <col className="c-ementa" /><col className="c-tram" /><col className="c-autor" />
          <col className="c-relator" /><col className="c-assessor" /><col className="c-status" /><col className="c-acoes" />
        </colgroup>
        <thead>
          <tr>
            <th>Proposição</th><th>Tipo</th><th>Casa</th><th>Ementa</th>
            <th>Tramitação</th><th>Autor</th><th>Relator</th><th>Assessor</th><th>Status</th><th></th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((p) => {
            const si = statusInfo(p.status);
            return (
              <tr key={p.id}>
                <td className="mono prop-nr">
                  <span className="prop-bolinha" style={{ background: si.cor }} title={si.rotulo} />
                  {p.link
                    ? <a href={p.link} target="_blank" rel="noreferrer" className="prop-link">{p.proposicao} <ExternalLink size={12} /></a>
                    : p.proposicao}
                </td>
                <td className="mono">{p.tipo}</td>
                <td className="mono" title={rotuloCasa(p.casa)}>{p.casa}</td>
                <td title={p.ementa}><div className="lc lc-3">{p.ementa}</div></td>
                <td className="prop-tram-col" title={p.tramitacao}><div className="lc lc-3">{p.tramitacao || "—"}</div></td>
                <td title={p.autor}><div className="lc lc-2">{p.autor}</div></td>
                <td title={p.relator}><div className="lc lc-2">{p.relator || "—"}</div></td>
                <td className="prop-assessor">{p.assessor || "—"}</td>
                <td><span className="prop-chip" style={{ color: si.cor, borderColor: si.cor }}>{si.rotulo}</span></td>
                <td>
                  <div className="row-actions">
                    <button className="icon-btn" title="Exportar infográfico (PDF)" onClick={() => exportarInfografico(p)}><FileDown size={16} /></button>
                    <button className="icon-btn" title="Editar" onClick={() => onEditar(p)}><Pencil size={16} /></button>
                    <button className="icon-btn" title="Excluir" onClick={() => { if (confirm(`Excluir a proposição ${p.proposicao}?`)) onExcluir(p.id); }}><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            );
          })}
          {linhas.length === 0 && (
            <tr><td colSpan={10} className="empty-row">{vazioTexto}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function ModalProposicao({ registro, onFechar, inserir, atualizar }) {
  const editando = !!registro.id;
  const [f, setF] = useState({ ...VAZIO, ...registro });
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [tram, setTram] = useState({ carregando: false, msg: "" });
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setErro(""); };

  async function atualizarTramitacao() {
    setTram({ carregando: true, msg: "" });
    try {
      const texto = await lerTramitacao(f.link);
      setF((s) => ({ ...s, tramitacao: texto }));
      setTram({ carregando: false, msg: "Tramitação atualizada pelo site." });
    } catch (e) {
      setTram({ carregando: false, msg: e?.message || "Falha ao ler a tramitação." });
    }
  }

  async function salvar(e) {
    e.preventDefault();
    const dados = { ...f, proposicao: normalizarProposicao(f.proposicao), autor: normalizarAutor(f.autor) };
    if (!dados.proposicao) { setErro("Informe o número da proposição."); return; }
    setSalvando(true);
    const res = editando ? await atualizar(registro.id, dados) : await inserir(dados);
    setSalvando(false);
    if (res.error) { setErro(msgErroSalvar(res.error, editando)); return; }
    onFechar();
  }

  return (
    <ModalFundo onFechar={onFechar}>
      <form className="modal-caixa" onSubmit={salvar}>
        <div className="modal-cab">
          <h2>{editando ? `Editar proposição ${registro.proposicao}` : "Nova proposição"}</h2>
          <button type="button" className="icon-btn" onClick={onFechar}><X size={18} /></button>
        </div>

        <div className="modal-corpo">
          <div className="form-grid">
            <Field label="Proposição" required hint="Nº/ano — normalizado ao salvar.">
              <input className="input" value={f.proposicao} onChange={set("proposicao")} placeholder="Ex: 4406/2021" />
            </Field>
            <Field label="Tipo">
              <input className="input" list="prop-tipos" value={f.tipo} onChange={set("tipo")} placeholder="PL" />
              <datalist id="prop-tipos">{TIPOS.map((t) => <option key={t} value={t} />)}</datalist>
            </Field>
            <Field label="Casa">
              <select className="input" value={f.casa} onChange={set("casa")}>
                {CASAS.map((c) => <option key={c.id} value={c.id}>{c.rotulo}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className="input" value={f.status} onChange={set("status")}>
                {STATUS_ORDEM.map((s) => <option key={s} value={s}>{STATUS[s].rotulo}</option>)}
              </select>
            </Field>
            <Field label="Autor">
              <input className="input" value={f.autor} onChange={set("autor")} placeholder="Nome (PARTIDO/UF)" />
            </Field>
            <Field label="Relator">
              <input className="input" value={f.relator} onChange={set("relator")} placeholder="Ex: Dep. Fulano" />
            </Field>
            <Field label="Assessor designado">
              <input className="input" value={f.assessor} onChange={set("assessor")} placeholder="Ex: Maj Torres" />
            </Field>
            <Field label="Link da proposição" hint="Câmara/Senado — habilita a atualização automática.">
              <input className="input" value={f.link} onChange={set("link")} placeholder="https://…" />
            </Field>
          </div>

          <Field label="Ementa">
            <textarea className="input textarea" rows={2} value={f.ementa} onChange={set("ementa")} />
          </Field>
          <Field label="Impacto">
            <textarea className="input textarea" rows={2} value={f.impacto} onChange={set("impacto")} />
          </Field>

          <Field label="Tramitação">
            <div className="prop-tram-cab">
              <button type="button" className="btn btn-ghost btn-sm" onClick={atualizarTramitacao}
                disabled={tram.carregando || !podeAtualizar(f.link)}
                title={podeAtualizar(f.link) ? "Lê as movimentações no site (Câmara/Senado)" : "Link sem fonte reconhecida — edite à mão"}>
                <RefreshCw size={14} className={tram.carregando ? "girando" : ""} /> {tram.carregando ? "Atualizando…" : "Atualizar pelo site"}
              </button>
              {tram.msg && <span className="prop-tram-msg">{tram.msg}</span>}
            </div>
            <textarea className="input textarea" rows={5} value={f.tramitacao} onChange={set("tramitacao")} />
          </Field>

          <div className="form-grid">
            <Field label="Atuação (A4.6)">
              <textarea className="input textarea" rows={2} value={f.atuacao} onChange={set("atuacao")} />
            </Field>
            <Field label="Percepção / Observações">
              <textarea className="input textarea" rows={2} value={f.percepcao} onChange={set("percepcao")} />
            </Field>
          </div>

          {erro && <div className="alert alert-error">{erro}</div>}
        </div>

        <div className="modal-rodape">
          <button type="button" className="btn btn-ghost" onClick={onFechar}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={salvando}>
            <Save size={16} /> {salvando ? "Salvando…" : editando ? "Salvar alterações" : "Adicionar"}
          </button>
        </div>
      </form>
    </ModalFundo>
  );
}
