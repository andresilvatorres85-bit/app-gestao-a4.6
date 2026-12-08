import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "../lib/supabaseClient.js";

// Notas em formato de checklist (estilo Google Keep) compartilhadas pela A4.6.
// Duas listas fixas: "pendencias" e "briefing". Cada item guarda texto, se
// está concluído (feito), uma posição (pos) para ordenar entre os irmãos e o
// item pai (pai_id), que permite subitens e subitens de subitens.
function mapItem(r) {
  return {
    id: r.id,
    lista: r.lista || "pendencias",
    texto: r.texto || "",
    feito: !!r.feito,
    feitoEm: r.feito_em || null,   // preenchido pelo banco ao concluir
    paiId: r.pai_id || null,
    pos: r.pos ?? 0,
    criadoPor: r.criado_por || "",
  };
}

// Ordem entre irmãos: a `pos` (o card monta a árvore e separa os concluídos).
const ordenar = (arr) => [...arr].sort((a, b) => a.pos - b.pos);

// Ids de um item e de todos os seus descendentes.
function comDescendentes(itens, id) {
  const out = [id];
  for (let k = 0; k < out.length; k++) {
    for (const i of itens) if (i.paiId === out[k]) out.push(i.id);
  }
  return out;
}

export function useChecklists(session) {
  const [itens, setItens] = useState([]);
  const [carregado, setCarregado] = useState(false);
  const [erro, setErro] = useState(null);
  const vivoRef = useRef(true);
  const itensRef = useRef(itens);
  itensRef.current = itens;

  const recarregar = useCallback(async () => {
    const res = await supabase.from("checklist_itens").select("*");
    if (!vivoRef.current) return;
    if (res.error) { setErro(res.error); setCarregado(true); return; }
    setErro(null);
    setItens(ordenar((res.data || []).map(mapItem)));
    setCarregado(true);
  }, []);

  useEffect(() => {
    vivoRef.current = true;
    if (!session) return () => { vivoRef.current = false; };
    recarregar();
    const canal = supabase
      .channel("checklist-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "checklist_itens" }, () => recarregar())
      .subscribe();
    return () => { vivoRef.current = false; supabase.removeChannel(canal); };
  }, [session, recarregar]);

  // `paiId` (opcional): cria o item como subitem de outro.
  const adicionar = useCallback(async (lista, texto, paiId = null) => {
    const t = (texto || "").trim();
    if (!t) return { error: null };
    const { data: sessao } = await supabase.auth.getUser();
    const rec = {
      lista, texto: t, feito: false,
      pos: Math.floor(Date.now() / 1000),
      criado_por: sessao?.user?.email || null,
      ...(paiId ? { pai_id: paiId } : {}),
    };
    // otimista: já aparece na lista antes da confirmação do servidor.
    // (o id provisório vem DEPOIS do mapItem, senão o id indefinido de `rec` o apaga)
    const provisorio = { ...mapItem(rec), id: "tmp_" + Math.random().toString(36).slice(2, 9) };
    setItens((prev) => ordenar([...prev, provisorio]));
    const res = await supabase.from("checklist_itens").insert(rec).select().single();
    if (!res.error) recarregar();
    return res;
  }, [recarregar]);

  // Concluir um item conclui também os seus subitens; reabrir um item reabre
  // os subitens e os itens acima dele (um pai não fica concluído com filho aberto).
  const alternar = useCallback(async (id, feito) => {
    const atual = itensRef.current;
    const ids = new Set(comDescendentes(atual, id));
    if (!feito) {
      const porId = new Map(atual.map((i) => [i.id, i]));
      for (let p = porId.get(id)?.paiId; p && porId.has(p); p = porId.get(p).paiId) ids.add(p);
    }
    const alvo = atual.filter((i) => ids.has(i.id) && i.feito !== feito).map((i) => i.id);
    if (!alvo.length) return { error: null };
    const agora = new Date().toISOString();
    setItens((prev) => ordenar(prev.map((i) => (alvo.includes(i.id)
      ? { ...i, feito, feitoEm: feito ? agora : null } : i))));
    const res = await supabase.from("checklist_itens").update({ feito }).in("id", alvo);
    if (!res.error) recarregar();
    return res;
  }, [recarregar]);

  // Move `id` para baixo de `paiId` (null = topo), na ordem `idsIrmaos` (os
  // irmãos já com o item movido no lugar). Regrava a `pos` dos irmãos.
  const reordenar = useCallback(async (id, paiId, idsIrmaos) => {
    const posDe = new Map(idsIrmaos.map((x, k) => [x, k + 1]));
    setItens((prev) => ordenar(prev.map((i) => (posDe.has(i.id)
      ? { ...i, pos: posDe.get(i.id), ...(i.id === id ? { paiId } : {}) } : i))));
    const atual = new Map(itensRef.current.map((i) => [i.id, i]));
    const ops = idsIrmaos.map((x, k) => {
      const mud = { pos: k + 1 };
      if (x === id && (atual.get(x)?.paiId || null) !== paiId) mud.pai_id = paiId;
      if (atual.get(x)?.pos === mud.pos && !("pai_id" in mud)) return null;
      return supabase.from("checklist_itens").update(mud).eq("id", x);
    }).filter(Boolean);
    const resps = await Promise.all(ops);
    const erro = resps.find((r) => r.error)?.error || null;
    recarregar();
    return { error: erro };
  }, [recarregar]);

  const remover = useCallback(async (id) => {
    // os subitens saem junto (no banco, pela chave estrangeira em cascata)
    const ids = new Set(comDescendentes(itensRef.current, id));
    setItens((prev) => prev.filter((i) => !ids.has(i.id)));
    const res = await supabase.from("checklist_itens").delete().eq("id", id);
    if (!res.error) recarregar();
    return res;
  }, [recarregar]);

  const editar = useCallback(async (id, texto) => {
    const t = (texto || "").trim();
    if (!t) return remover(id);
    setItens((prev) => prev.map((i) => (i.id === id ? { ...i, texto: t } : i)));
    const res = await supabase.from("checklist_itens").update({ texto: t }).eq("id", id);
    if (!res.error) recarregar();
    return res;
  }, [recarregar, remover]);

  return { itens, carregado, erro, adicionar, alternar, editar, remover, reordenar };
}
