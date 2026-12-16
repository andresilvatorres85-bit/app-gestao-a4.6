// Ocorrências dos eventos da agenda num intervalo [rIni, rFim] (ms), com as
// recorrências (diária, semanal, mensal, anual) expandidas e as exceções
// ("somente esta ocorrência" excluída) removidas. Usada pelo Calendário e pela
// página Início.
const p2 = (n) => String(n).padStart(2, "0");
const ymd = (d) => { const x = new Date(d); return `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`; };

export function expandirEventos(eventos, rIni, rFim) {
  const passo = (d, rec) => {
    const x = new Date(d);
    if (rec === "diaria") x.setDate(x.getDate() + 1);
    else if (rec === "semanal") x.setDate(x.getDate() + 7);
    else if (rec === "mensal") x.setMonth(x.getMonth() + 1);
    else if (rec === "anual") x.setFullYear(x.getFullYear() + 1);
    else x.setDate(x.getDate() + 1);
    return x;
  };
  const out = [];
  for (const e of eventos) {
    if (e.inicio == null) continue;
    const rec = e.recorrencia || "nao";
    const dur = (e.fim ?? e.inicio) - e.inicio;
    const exc = Array.isArray(e.excecoes) ? e.excecoes : [];
    if (rec === "nao") {
      if ((e.fim ?? e.inicio) >= rIni && e.inicio <= rFim) out.push({ ...e, _base: e });
      continue;
    }
    let cur = new Date(e.inicio), g = 0;
    while (cur.getTime() + dur < rIni && g < 4000) { cur = passo(cur, rec); g++; }
    while (cur.getTime() <= rFim && g < 4000) {
      const ini = cur.getTime();
      if (!exc.includes(ymd(ini))) out.push({ ...e, inicio: ini, fim: ini + dur, _base: e });
      cur = passo(cur, rec); g++;
    }
  }
  return out;
}
