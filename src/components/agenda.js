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

// ------------------------------------------------------------ exportar (.ics)
// Arquivo iCalendar (RFC 5545) com as ocorrências informadas — abre no Outlook,
// Google Agenda e Calendário do celular. Cada ocorrência vira um evento simples
// (as recorrências já vêm expandidas), com o nome do calendário como categoria.
const icsTexto = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsUtc = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsData = (ms) => ymd(ms).replace(/-/g, "");
// linhas de até 75 octetos (dobra com espaço no início da continuação)
const dobrar = (linha) => {
  const out = []; let resto = linha;
  while (new TextEncoder().encode(resto).length > 75) {
    let n = 74; while (new TextEncoder().encode(resto.slice(0, n)).length > 74) n--;
    out.push(resto.slice(0, n)); resto = " " + resto.slice(n);
  }
  out.push(resto);
  return out.join("\r\n");
};

export function gerarICS(ocorrencias, nomeCal = () => "") {
  const agora = icsUtc(Date.now());
  const linhas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gestao A4.6//Calendario//PT-BR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of ocorrencias) {
    const id = `${(e._base || e).id || "evento"}-${e.inicio}@gestao-a46`;
    linhas.push("BEGIN:VEVENT", `UID:${id}`, `DTSTAMP:${agora}`);
    if (e.diaInteiro) {
      const fimDia = new Date(e.fim ?? e.inicio); fimDia.setHours(0, 0, 0, 0); fimDia.setDate(fimDia.getDate() + 1);
      linhas.push(`DTSTART;VALUE=DATE:${icsData(e.inicio)}`, `DTEND;VALUE=DATE:${icsData(fimDia.getTime())}`);
    } else {
      linhas.push(`DTSTART:${icsUtc(e.inicio)}`, `DTEND:${icsUtc(e.fim ?? e.inicio + 3600000)}`);
    }
    linhas.push(`SUMMARY:${icsTexto(e.titulo)}`);
    if (e.local) linhas.push(`LOCATION:${icsTexto(e.local)}`);
    if (e.descricao) linhas.push(`DESCRIPTION:${icsTexto(e.descricao)}`);
    const cal = nomeCal(e.cor);
    if (cal) linhas.push(`CATEGORIES:${icsTexto(cal)}`);
    linhas.push("END:VEVENT");
  }
  linhas.push("END:VCALENDAR");
  return linhas.map(dobrar).join("\r\n") + "\r\n";
}

export function baixarICS(ocorrencias, nomeCal, nomeArquivo = "agenda.ics") {
  const blob = new Blob([gerarICS(ocorrencias, nomeCal)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nomeArquivo;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
