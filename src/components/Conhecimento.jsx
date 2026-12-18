import { useState, useMemo } from "react";
import { ExternalLink, Plus, Pencil, Trash2, X, Save, Search, ArrowRight, Scale, ListChecks, Repeat, Contact, Newspaper } from "lucide-react";
import { ModalFundo } from "./UI.jsx";
import { useLegislacao } from "./useLegislacao.js";
import { useRecebimento } from "./useRecebimento.js";
import { useContatos } from "./useContatos.js";
import { useRotina } from "./useRotina.js";
import Recebimento from "./Recebimento.jsx";
import Contatos, { GRUPOS } from "./Contatos.jsx";
import RotinaAsseOrc, { CARDS, ROTINA_DIARIA } from "./RotinaAsseOrc.jsx";
import Conjuntura from "./Conjuntura.jsx";
import { useConjuntura } from "./useConjuntura.js";
import { useAcesso } from "../acessos.js";

// Cores por tipo de legislação (na ordem das seções). Cada seção usa uma cor
// no título e na borda/realce dos seus cards.
const PALETA_SECOES = ["#3B6FB0", "#3F9D6B", "#C6543F", "#7A5AC2", "#C79A3A", "#3AA6A6", "#C25A93"];
// Seções padrão de legislação (opções da lista suspensa ao criar/editar).
const SECOES_PADRAO = ["Legislação principal", "Legislação de emendas", "Execução orçamentária", "Legislação complementar"];

// Áreas do módulo: rótulo, descrição, ícone e o que a contagem do cartão conta.
const AREAS = [
  { id: "conjuntura", rotulo: "Conjuntura", desc: "Relatórios diários de conjuntura", Icone: Newspaper, unid: ["relatório", "relatórios"] },
  { id: "rotina", rotulo: "Rotina Asse Orç", desc: "Rotina diária e o passo a passo de cada processo", Icone: Repeat, unid: ["item", "itens"] },
  { id: "legislacao", rotulo: "Legislação", desc: "Normas do orçamento, com link para o texto oficial", Icone: Scale, unid: ["norma", "normas"] },
  { id: "contatos", rotulo: "Contatos", desc: "Agenda de contatos por órgão", Icone: Contact, unid: ["contato", "contatos"] },
  { id: "recebimento", rotulo: "Recebimento Função", desc: "Check list das atividades ao assumir a função", Icone: ListChecks, unid: ["atividade", "atividades"] },
];
const normal = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// todos os textos de um valor (objetos/listas do relatório de conjuntura e dos contatos)
function textos(v, out = []) {
  if (v == null) return out;
  if (typeof v === "string" || typeof v === "number") out.push(String(v));
  else if (Array.isArray(v)) v.forEach((x) => textos(x, out));
  else if (typeof v === "object") Object.values(v).forEach((x) => textos(x, out));
  return out;
}
// trecho do texto em volta do termo encontrado
function trecho(texto, termo) {
  const t = String(texto || "").replace(/\s+/g, " ").trim();
  const i = normal(t).indexOf(termo);
  if (i < 0) return t.slice(0, 140);
  const ini = Math.max(0, i - 50);
  return `${ini > 0 ? "…" : ""}${t.slice(ini, i + termo.length + 90)}${i + termo.length + 90 < t.length ? "…" : ""}`;
}

// Módulo CONHECIMENTO: cabeçalho, painel de áreas (com contagens), busca em
// todas as áreas e o conteúdo da área aberta.
export default function Conhecimento({ session }) {
  const [aba, setAba] = useState(null); // null = primeira área liberada (Conjuntura)
  const [busca, setBusca] = useState("");
  const legislacao = useLegislacao(session);
  const recebimento = useRecebimento(session);
  const contatos = useContatos(session);
  const rotina = useRotina(session);
  const conjuntura = useConjuntura(session);

  const { pode } = useAcesso();
  const areas = AREAS.filter((a) => pode(`conhecimento.${a.id}`));
  // Aba atual retirada do usuário → primeira liberada.
  const atual = areas.some((a) => a.id === aba) ? aba : areas[0]?.id;
  const area = areas.find((a) => a.id === atual);

  const contagem = {
    legislacao: legislacao.itens?.length || 0,
    recebimento: recebimento.itens?.length || 0,
    rotina: rotina.itens?.length || 0,
    contatos: contatos.itens?.length || 0,
    conjuntura: conjuntura.relatorios?.length || 0,
  };

  // Busca em todas as áreas liberadas.
  const termo = normal(busca.trim());
  const resultados = useMemo(() => {
    if (termo.length < 2) return null;
    const ok = (id) => areas.some((a) => a.id === id);
    const r = [];
    if (ok("legislacao")) for (const it of legislacao.itens || []) {
      const alvo = `${it.nome} ${it.descricao} ${it.secao}`;
      if (normal(alvo).includes(termo)) r.push({ area: "legislacao", chave: it.id, titulo: it.nome, sub: it.secao, texto: trecho(it.descricao || it.nome, termo), url: it.url });
    }
    if (ok("recebimento")) for (const it of recebimento.itens || []) {
      if (normal(it.texto).includes(termo)) r.push({ area: "recebimento", chave: it.id, titulo: trecho(it.texto, termo), sub: it.parentId ? "subatividade" : "atividade" });
    }
    if (ok("rotina")) for (const it of rotina.itens || []) {
      if (normal(it.texto).includes(termo)) r.push({ area: "rotina", chave: it.id, titulo: trecho(it.texto, termo), sub: [ROTINA_DIARIA, ...CARDS].find((c) => c.id === it.card)?.titulo || it.card });
    }
    if (ok("contatos")) for (const it of contatos.itens || []) {
      const t = textos(it.dados).join(" · ");
      if (normal(t).includes(termo)) {
        const d = it.dados || {};
        r.push({ area: "contatos", chave: it.id, titulo: d.nomeGuerra || d.nome || "Contato", sub: GRUPOS.find((g) => g.id === it.grupo)?.nome || it.grupo, texto: trecho(t, termo) });
      }
    }
    if (ok("conjuntura")) for (const rel of conjuntura.relatorios || []) {
      const t = textos(rel.conteudo).join(" ");
      if (normal(t).includes(termo)) r.push({ area: "conjuntura", chave: rel.id || rel.data, titulo: `Relatório de ${String(rel.data || "").split("-").reverse().join("/")}`, texto: trecho(t, termo) });
    }
    return r;
  }, [termo, legislacao.itens, recebimento.itens, rotina.itens, contatos.itens, conjuntura.relatorios]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="view-pad conhec-wrap conh-pagina">
      <header className="conh-cab">
        <div className="conh-cab-txt">
          <span className="conh-eyebrow">Conhecimento · base de referência da Subassessoria</span>
          <h1 className="page-title">{resultados ? "Busca no Conhecimento" : area?.rotulo || "Conhecimento"}</h1>
          <p className="page-sub">{resultados ? `${resultados.length} resultado${resultados.length === 1 ? "" : "s"} para “${busca.trim()}”` : area?.desc}</p>
        </div>
        <label className="conh-busca">
          <Search size={16} aria-hidden="true" />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar em todo o Conhecimento"
            aria-label="Buscar em todo o Conhecimento" onKeyDown={(e) => { if (e.key === "Escape") setBusca(""); }} />
          {busca && <button type="button" aria-label="Limpar busca" onClick={() => setBusca("")}><X size={14} /></button>}
        </label>
      </header>

      <nav className="conh-areas" aria-label="Áreas do Conhecimento">
        {areas.map(({ id, rotulo, desc, Icone, unid }) => {
          const n = contagem[id];
          return (
            <button key={id} type="button" className={`conh-area${atual === id && !resultados ? " ativo" : ""}`}
              aria-current={atual === id && !resultados ? "page" : undefined}
              onClick={() => { setAba(id); setBusca(""); }}>
              <span className="conh-area-ic"><Icone size={18} strokeWidth={1.8} /></span>
              <span className="conh-area-txt">
                <b>{rotulo}</b>
                <span>{desc}</span>
              </span>
              <span className="conh-area-n">{n.toLocaleString("pt-BR")} {n === 1 ? unid[0] : unid[1]}</span>
            </button>
          );
        })}
      </nav>

      {resultados ? (
        <ResultadosBusca resultados={resultados} areas={areas} abrir={(id) => { setAba(id); setBusca(""); }} />
      ) : (
        <>
          {atual === "legislacao" && <Legislacao leg={legislacao} />}
          {atual === "recebimento" && <Recebimento rec={recebimento} />}
          {atual === "rotina" && <RotinaAsseOrc rotina={rotina} />}
          {atual === "contatos" && <Contatos contatos={contatos} />}
          {atual === "conjuntura" && <Conjuntura conjuntura={conjuntura} />}
        </>
      )}
    </div>
  );
}

// Resultados da busca, agrupados por área.
function ResultadosBusca({ resultados, areas, abrir }) {
  if (!resultados.length) return <p className="conh-vazio">Nada encontrado nas áreas do Conhecimento.</p>;
  return (
    <div className="conh-resultados">
      {areas.filter((a) => resultados.some((r) => r.area === a.id)).map(({ id, rotulo, Icone }) => {
        const doGrupo = resultados.filter((r) => r.area === id);
        return (
          <section key={id} className="conh-res-grupo">
            <div className="conh-res-cab">
              <h2><Icone size={16} strokeWidth={1.8} /> {rotulo} <span>{doGrupo.length}</span></h2>
              <button type="button" className="conh-link" onClick={() => abrir(id)}>Abrir {rotulo} <ArrowRight size={14} /></button>
            </div>
            <ul>
              {doGrupo.slice(0, 30).map((r) => (
                <li key={r.chave}>
                  {r.url ? (
                    <a className="conh-res-item" href={r.url} target="_blank" rel="noopener noreferrer">
                      <b>{r.titulo} <ExternalLink size={12} /></b>
                      {r.sub && <span className="conh-res-sub">{r.sub}</span>}
                      {r.texto && <span className="conh-res-txt">{r.texto}</span>}
                    </a>
                  ) : (
                    <button type="button" className="conh-res-item" onClick={() => abrir(id)}>
                      <b>{r.titulo}</b>
                      {r.sub && <span className="conh-res-sub">{r.sub}</span>}
                      {r.texto && <span className="conh-res-txt">{r.texto}</span>}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {doGrupo.length > 30 && <p className="conh-res-mais">+ {doGrupo.length - 30} na área {rotulo}</p>}
          </section>
        );
      })}
    </div>
  );
}

function Legislacao({ leg }) {
  const { itens = [], carregado, erro, inserir, atualizar, excluir } = leg || {};
  const [modal, setModal] = useState(null); // {id?, secao, nome, url, descricao}
  const [secaoSel, setSecaoSel] = useState(null); // filtro por seção (null = todas)

  // Agrupa por seção, preservando a ordem (menor pos primeiro). Cada seção
  // recebe uma cor da paleta (para o título e a borda dos cards).
  const grupos = useMemo(() => {
    const mapa = new Map();
    for (const it of itens) {
      if (!mapa.has(it.secao)) mapa.set(it.secao, []);
      mapa.get(it.secao).push(it);
    }
    return [...mapa.entries()].map(([titulo, lista], i) => ({ titulo, lista, cor: PALETA_SECOES[i % PALETA_SECOES.length] }));
  }, [itens]);

  const secoes = useMemo(() => [...new Set(itens.map((i) => i.secao).filter(Boolean))], [itens]);

  function novo() { setModal({ secao: grupos[0]?.titulo || "", nome: "", url: "", descricao: "" }); }
  function editar(it) { setModal({ id: it.id, secao: it.secao, nome: it.nome, url: it.url, descricao: it.descricao }); }

  return (
    <div className="leg-grupos">
      <div className="leg-topo">
        <p className="page-sub leg-intro">
          Clique no nome da norma para abrir o texto oficial. Passe o mouse sobre um item para editar ou excluir.
        </p>
        <button className="btn btn-primary btn-sm leg-add" onClick={novo}><Plus size={15} /> Nova legislação</button>
      </div>

      {erro && (
        <div className="lexor-aviso-erro">
          A base de legislação não pôde ser lida ou gravada. Rode o script
          <code> supabase_legislacao.sql </code> no SQL Editor do Supabase para criar a tabela.
        </div>
      )}

      {!carregado ? (
        <div className="loading-state">Carregando legislação…</div>
      ) : grupos.length === 0 ? (
        <p className="leg-vazio">Nenhuma legislação cadastrada. Use “Nova legislação” para incluir.</p>
      ) : (
        <>
        {grupos.length > 1 && (
          <div className="leg-secoes" role="group" aria-label="Filtrar por seção">
            <button type="button" className={`leg-sec-chip${!secaoSel ? " ativo" : ""}`} onClick={() => setSecaoSel(null)}>
              Todas <span>{itens.length}</span>
            </button>
            {grupos.map((g) => (
              <button key={g.titulo} type="button" style={{ "--leg-cor": g.cor }}
                className={`leg-sec-chip${secaoSel === g.titulo ? " ativo" : ""}`}
                onClick={() => setSecaoSel(secaoSel === g.titulo ? null : g.titulo)}>
                <i aria-hidden="true" /> {g.titulo || "Sem seção"} <span>{g.lista.length}</span>
              </button>
            ))}
          </div>
        )}
        {grupos.filter((g) => !secaoSel || g.titulo === secaoSel).map((sec) => (
        <section key={sec.titulo} className="leg-grupo" style={{ "--leg-cor": sec.cor, "--leg-cor-bg": sec.cor + "14" }}>
          <h2 className="leg-grupo-tit">{sec.titulo}</h2>
          <ul className="leg-lista">
            {sec.lista.map((it) => (
              <li key={it.id} className="leg-item">
                <div className="leg-item-cab">
                  {it.url ? (
                    <a className="leg-nome" href={it.url} target="_blank" rel="noopener noreferrer" title={`Abrir: ${it.nome}`}>
                      <span>{it.nome}</span>
                      <ExternalLink size={13} className="leg-nome-ic" />
                    </a>
                  ) : (
                    <span className="leg-nome leg-nome-sem">{it.nome}</span>
                  )}
                  <div className="leg-acoes">
                    <button className="icon-btn" title="Editar" onClick={() => editar(it)}><Pencil size={14} /></button>
                    <button className="icon-btn" title="Excluir"
                      onClick={() => { if (confirm(`Excluir "${it.nome}"?`)) excluir?.(it.id); }}><Trash2 size={14} /></button>
                  </div>
                </div>
                {it.descricao && <p className="leg-desc">{it.descricao}</p>}
              </li>
            ))}
          </ul>
        </section>
        ))}
        </>
      )}

      {modal && (
        <ModalLegislacao estado={modal} secoes={secoes}
          onFechar={() => setModal(null)}
          onSalvar={async (d) => {
            const res = d.id ? await atualizar(d.id, d) : await inserir(d);
            if (!res?.error) setModal(null);
            return res;
          }} />
      )}
    </div>
  );
}

function ModalLegislacao({ estado, secoes, onFechar, onSalvar }) {
  const [f, setF] = useState(estado);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const opcoesSecao = useMemo(() => [...new Set([...SECOES_PADRAO, ...secoes])], [secoes]);
  function onSecao(e) {
    const v = e.target.value;
    setF((s) => ({ ...s, secao: v === "__outra__" ? "" : v }));
  }

  async function salvar(ev) {
    ev.preventDefault();
    if (!f.nome.trim()) { setErro("Informe o nome da legislação."); return; }
    setSalvando(true);
    const res = await onSalvar(f);
    setSalvando(false);
    if (res?.error) setErro("Não foi possível salvar: " + (res.error.message || "erro"));
  }

  return (
    <ModalFundo onFechar={onFechar}>
      <form className="modal-caixa" onSubmit={salvar}>
        <div className="modal-cab">
          <h2>{estado.id ? "Editar legislação" : "Nova legislação"}</h2>
          <button type="button" className="icon-btn" onClick={onFechar}><X size={18} /></button>
        </div>
        <div className="modal-corpo cal-campo-col">
          <div className="cal-campo">
            <span className="cal-campo-rot">Seção</span>
            <select className="input" value={opcoesSecao.includes(f.secao) ? f.secao : "__outra__"} onChange={onSecao}>
              {opcoesSecao.map((s) => <option key={s} value={s}>{s}</option>)}
              <option value="__outra__">Outra seção…</option>
            </select>
            {(!opcoesSecao.includes(f.secao)) && (
              <input className="input leg-secao-nova" value={f.secao} onChange={set("secao")}
                placeholder="Nome da nova seção" autoFocus />
            )}
          </div>
          <div className="cal-campo">
            <span className="cal-campo-rot">Nome</span>
            <input className="input" autoFocus value={f.nome} onChange={set("nome")} placeholder="Ex: Lei Complementar 210-2024" />
          </div>
          <div className="cal-campo">
            <span className="cal-campo-rot">Link (URL)</span>
            <input className="input" value={f.url} onChange={set("url")} placeholder="https://…" inputMode="url" />
          </div>
          <div className="cal-campo">
            <span className="cal-campo-rot">Descrição</span>
            <textarea className="input textarea" rows={4} value={f.descricao} onChange={set("descricao")} placeholder="Do que trata a norma…" />
          </div>
          {erro && <div className="alert alert-error">{erro}</div>}
        </div>
        <div className="modal-rodape">
          <span />
          <div className="cal-modal-acoes">
            <button type="button" className="btn btn-ghost" onClick={onFechar}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={salvando}><Save size={15} /> {salvando ? "Salvando…" : "Salvar"}</button>
          </div>
        </div>
      </form>
    </ModalFundo>
  );
}
