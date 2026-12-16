import { useState, useMemo, useRef, useEffect } from "react";
import { Plus, X, Check, GripVertical, CornerDownRight } from "lucide-react";

// Card de nota em formato de checklist (estilo Google Keep).
// `lista` é o identificador da lista ("pendencias" | "briefing"); `titulo` é o
// rótulo exibido. Os itens chegam já filtrados desta lista.
//
// - Itens em árvore: item › subitem › subitem de subitem (3 níveis).
// - Abertos em cima, arrastáveis pela alça (mouse e toque) para reordenar —
//   inclusive para dentro de outro item ou para fora dele.
// - Concluídos embaixo: só os 5 mais recentes ficam à mostra.
const MAX_NIVEL = 2;        // 0 = item, 1 = subitem, 2 = subitem de subitem
const MAX_CONCLUIDOS = 5;

// `acao` (opcional): elemento à direita do título (ex.: link para o Calendário).
// `recolherConcluidos`: os concluídos ficam escondidos atrás de um botão.
export default function ChecklistCard({ titulo, lista, tom, itens = [], adicionar, alternar, editar, remover, reordenar, acao, recolherConcluidos = false, className = "" }) {
  const [verFeitos, setVerFeitos] = useState(!recolherConcluidos);
  const [novo, setNovo] = useState("");
  const [editId, setEditId] = useState(null);
  const [rascunho, setRascunho] = useState("");
  const [subDe, setSubDe] = useState(null);     // item recebendo novo subitem
  const [subTexto, setSubTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const [arrasto, setArrasto] = useState(null); // { id, alvo, lado }
  const arrastoRef = useRef(null);
  const listaRef = useRef(null);

  // Índices da árvore.
  const { porId, filhos } = useMemo(() => {
    const porId = new Map(itens.map((i) => [i.id, i]));
    const filhos = new Map();
    for (const i of itens) {
      const p = i.paiId && porId.has(i.paiId) ? i.paiId : null;
      if (!filhos.has(p)) filhos.set(p, []);
      filhos.get(p).push(i);
    }
    for (const arr of filhos.values()) arr.sort((a, b) => a.pos - b.pos);
    return { porId, filhos };
  }, [itens]);

  const paiDe = (i) => (i.paiId && porId.has(i.paiId) ? i.paiId : null);
  const nivelDe = (id) => { let n = 0; for (let p = paiDe(porId.get(id)); p; p = paiDe(porId.get(p))) n++; return n; };
  const alturaDe = (id) => Math.max(0, ...(filhos.get(id) || []).map((f) => 1 + alturaDe(f.id)));
  const ehDescendente = (id, de) => { for (let p = id; p; p = paiDe(porId.get(p))) if (p === de) return true; return false; };

  const raizesAbertas = (filhos.get(null) || []).filter((i) => !i.feito);
  // Concluídos "de cabeça": itens concluídos cujo pai não está concluído.
  const feitosTodos = useMemo(() => itens
    .filter((i) => i.feito && !(paiDe(i) && porId.get(i.paiId).feito))
    .sort((a, b) => (Date.parse(b.feitoEm || 0) || 0) - (Date.parse(a.feitoEm || 0) || 0) || b.pos - a.pos),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [itens, porId]);
  const feitos = feitosTodos.slice(0, MAX_CONCLUIDOS);

  function avisar(res) {
    if (res?.error) setAviso("Não foi possível salvar. Se o erro persistir, rode o supabase_checklists.sql no Supabase.");
  }

  async function enviarNovo() {
    const t = novo.trim();
    if (!t) return;
    setNovo("");
    avisar(await adicionar?.(lista, t));
  }

  async function enviarSub(paiId) {
    const t = subTexto.trim();
    setSubDe(null); setSubTexto("");
    if (t) avisar(await adicionar?.(lista, t, paiId));
  }

  function salvarEdicao(id) {
    editar?.(id, rascunho);
    setEditId(null);
  }

  // ---- arrastar para reordenar (pointer events: funciona no toque) ----
  function alvoEm(x, y) {
    const a = arrastoRef.current;
    const el = document.elementFromPoint(x, y)?.closest?.("[data-chk-id]");
    if (!el || !listaRef.current?.contains(el)) return null;
    const id = el.getAttribute("data-chk-id");
    if (!id || ehDescendente(id, a.id)) return null;
    const r = el.getBoundingClientRect();
    const lado = y < r.top + r.height / 2 ? "antes" : "depois";
    // o item vira irmão do alvo: respeita o limite de 3 níveis
    if (nivelDe(id) + alturaDe(a.id) > MAX_NIVEL) return null;
    return { alvo: id, lado };
  }

  function iniciarArrasto(e, id) {
    if (e.button != null && e.button !== 0) return;
    e.preventDefault();
    const a = { id, alvo: null, lado: null };
    arrastoRef.current = a;
    setArrasto({ ...a });
  }

  useEffect(() => {
    if (!arrasto) return undefined;
    const mover = (e) => {
      const a = arrastoRef.current;
      if (!a) return;
      e.preventDefault();
      const t = alvoEm(e.clientX, e.clientY);
      a.alvo = t?.alvo || null; a.lado = t?.lado || null;
      setArrasto({ ...a });
    };
    const soltar = () => {
      const a = arrastoRef.current;
      arrastoRef.current = null;
      setArrasto(null);
      if (!a?.alvo || a.alvo === a.id) return;
      const alvo = porId.get(a.alvo);
      const novoPai = paiDe(alvo);
      const irmaos = (filhos.get(novoPai) || []).filter((i) => !i.feito && i.id !== a.id).map((i) => i.id);
      const k = irmaos.indexOf(a.alvo) + (a.lado === "depois" ? 1 : 0);
      irmaos.splice(k, 0, a.id);
      Promise.resolve(reordenar?.(a.id, novoPai, irmaos)).then(avisar);
    };
    window.addEventListener("pointermove", mover, { passive: false });
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrasto != null, porId, filhos]);

  const linha = (i, nivel, aberta) => {
    const subs = (filhos.get(i.id) || []).filter((f) => (aberta ? !f.feito : true));
    const classeAlvo = arrasto && arrasto.alvo && arrasto.alvo === i.id ? ` chk-alvo-${arrasto.lado}` : "";
    return (
      <li key={i.id} className={`chk-no${arrasto && arrasto.id === i.id ? " chk-arrastando" : ""}`}>
        <div data-chk-id={aberta ? i.id : undefined}
          className={`chk-item ${i.feito ? "chk-item-feito" : ""}${classeAlvo}`}>
          {aberta && (
            <button type="button" className="chk-grip" title="Arraste para reordenar"
              aria-label="Arraste para reordenar" onPointerDown={(e) => iniciarArrasto(e, i.id)}>
              <GripVertical size={13} />
            </button>
          )}
          <button type="button" className="chk-box" aria-pressed={i.feito}
            title={i.feito ? "Desmarcar" : "Concluir"} onClick={() => alternar?.(i.id, !i.feito)}>
            {i.feito && <Check size={12} strokeWidth={3} />}
          </button>
          {editId === i.id ? (
            <input className="input chk-edit" autoFocus value={rascunho}
              onChange={(e) => setRascunho(e.target.value)}
              onBlur={() => salvarEdicao(i.id)}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEditId(null); }} />
          ) : (
            <button type="button" className="chk-txt" title="Editar"
              onClick={() => { setEditId(i.id); setRascunho(i.texto); }}>
              {i.texto}
              {!aberta && nivel === 0 && paiDe(i) && (
                <span className="chk-de"> · em {porId.get(i.paiId).texto}</span>
              )}
            </button>
          )}
          {aberta && nivelDe(i.id) < MAX_NIVEL && (
            <button type="button" className="icon-btn chk-acao" title="Adicionar subitem"
              onClick={() => { setSubDe(i.id); setSubTexto(""); }}>
              <CornerDownRight size={13} />
            </button>
          )}
          <button type="button" className="icon-btn chk-acao chk-del" title="Remover" onClick={() => remover?.(i.id)}>
            <X size={13} />
          </button>
        </div>
        {(subs.length > 0 || subDe === i.id) && (
          <ul className="chk-lista chk-subs">
            {subs.map((f) => linha(f, nivel + 1, aberta))}
            {subDe === i.id && (
              <li className="chk-item chk-sub-novo">
                <CornerDownRight size={13} className="chk-add-ico" />
                <input className="input chk-edit" autoFocus placeholder="Novo subitem" value={subTexto}
                  onChange={(e) => setSubTexto(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") enviarSub(i.id); if (e.key === "Escape") setSubDe(null); }}
                  onBlur={() => enviarSub(i.id)} />
              </li>
            )}
          </ul>
        )}
      </li>
    );
  };

  return (
    <section className={`chk-card${tom ? ` chk-card-${tom}` : ""}${arrasto ? " chk-card-arrasto" : ""}${className ? ` ${className}` : ""}`}>
      {acao ? (
        <div className="chk-cab"><p className="chk-tit">{titulo}</p>{acao}</div>
      ) : <p className="chk-tit">{titulo}</p>}

      <div className="chk-add">
        <Plus size={14} className="chk-add-ico" />
        <input className="chk-add-in" placeholder="Adicionar item" value={novo}
          onChange={(e) => setNovo(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") enviarNovo(); }} />
      </div>
      {aviso && <p className="chk-aviso" onClick={() => setAviso("")}>{aviso}</p>}

      {itens.length === 0 ? (
        <p className="chk-vazio">Nenhum item ainda.</p>
      ) : (
        <>
          <ul className="chk-lista" ref={listaRef}>{raizesAbertas.map((i) => linha(i, 0, true))}</ul>
          {feitos.length > 0 && recolherConcluidos && (
            <button type="button" className="chk-ver-feitos" aria-expanded={verFeitos} onClick={() => setVerFeitos((v) => !v)}>
              {verFeitos ? "Ocultar concluídos" : `Mostrar concluídos (${feitos.length})`}
            </button>
          )}
          {feitos.length > 0 && verFeitos && (
            <>
              <p className="chk-sep">
                {feitosTodos.length > MAX_CONCLUIDOS
                  ? `Últimos ${MAX_CONCLUIDOS} concluídos`
                  : `${feitos.length} concluído${feitos.length > 1 ? "s" : ""}`}
              </p>
              <ul className="chk-lista chk-lista-feitos">{feitos.map((i) => linha(i, 0, false))}</ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
