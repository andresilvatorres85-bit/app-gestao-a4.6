import { useState } from "react";
import { Landmark, UsersRound, Gauge, Settings, ListChecks, KeyRound, ShieldCheck, UserRound, ChevronRight } from "lucide-react";
import PartidosPanel from "./PartidosPanel.jsx";
import Usuarios from "./Usuarios.jsx";
import EstrategiaConfigPanel from "./EstrategiaConfigPanel.jsx";
import AcessosPanel from "./AcessosPanel.jsx";
import { useAcesso, normalizar } from "../acessos.js";
import { carregarConfigLocal } from "../loa/estrategiaCfg.js";

const CHAVE_SECAO = "config.secao";
const lerSecao = () => { try { return localStorage.getItem(CHAVE_SECAO); } catch { return null; } };
const gravarSecao = (v) => { try { localStorage.setItem(CHAVE_SECAO, v); } catch { /* sem armazenamento */ } };
const iniciais = (nome) => String(nome || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

// Módulo CONFIGURAÇÕES: painel de resumo + navegação lateral por módulo
// (Geral, Métricas, LOA) e o conteúdo da seção escolhida ao lado.
export default function Configuracoes({ partidos, usuarios, emailAtual }) {
  const [secao, setSecao] = useState(lerSecao);
  const [, setVersao] = useState(0); // re-render após salvar as listas da Estratégia
  const { pode, haAdmin, ehAdmin, eu } = useAcesso();
  const somenteLeitura = haAdmin && !ehAdmin; // só administradores alteram usuários

  const admins = usuarios.filter((u) => u.admin).length;
  const restritos = usuarios.filter((u) => !u.admin && normalizar(Array.isArray(u.bloqueios) ? u.bloqueios : []).length).length;
  const semEmail = usuarios.filter((u) => !u.email).length;
  const espectro = { E: 0, C: 0, D: 0 };
  partidos.forEach((p) => { if (espectro[p.espectro] != null) espectro[p.espectro] += 1; });
  const estrategiaPropria = !!carregarConfigLocal();

  const grupos = [
    {
      id: "geral", titulo: "Geral", icone: Settings,
      secoes: [
        { id: "usuarios", titulo: "Usuários", icone: UsersRound, n: usuarios.length,
          desc: "Quem usa o aplicativo e o e-mail de login de cada pessoa (preenche “Registrado por”).",
          corpo: () => <Usuarios usuarios={usuarios} emailAtual={emailAtual} somenteLeitura={somenteLeitura} /> },
        { id: "acessos", titulo: "Acessos", icone: KeyRound, admin: true, n: haAdmin ? restritos : null,
          desc: "O que cada usuário vê: módulos, abas, subabas e recursos.",
          corpo: () => haAdmin
            ? <AcessosPanel usuarios={usuarios} emailAtual={emailAtual} />
            : <p className="config-help">
                Nenhum administrador definido ainda — por enquanto todos têm acesso a tudo. Rode o
                script <code>supabase_acessos.sql</code> no SQL Editor do Supabase e, em seguida, a linha
                do final do script com o seu e-mail de login para se tornar administrador.
              </p> },
      ],
    },
    {
      id: "metricas", titulo: "Métricas", icone: Gauge,
      secoes: [
        { id: "partidos", titulo: "Partidos e espectro", icone: Landmark, n: partidos.length,
          desc: "Siglas e espectro político usados nos lançamentos de Senador e Deputado.",
          corpo: () => <PartidosPanel partidos={partidos} /> },
      ],
    },
    {
      id: "loa", titulo: "LOA", icone: Landmark,
      secoes: [
        { id: "estrategia", titulo: "Listas da Estratégia", icone: ListChecks, n: null,
          desc: "Listas de mandato e selos eleitorais dos relatórios da aba Estratégia.",
          corpo: () => <EstrategiaConfigPanel aoMudar={() => setVersao((v) => v + 1)} /> },
      ],
    },
  ];

  // Seções liberadas ao usuário; "Acessos" só para administradores (ou, sem
  // nenhum administrador definido, para mostrar como configurar).
  const visiveis = grupos
    .map((g) => ({ ...g, secoes: g.secoes.filter((s) => s.admin
      ? (ehAdmin || !haAdmin)
      : pode(`config.${g.id}.${s.id}`)) }))
    .filter((g) => g.secoes.length);
  const todas = visiveis.flatMap((g) => g.secoes.map((s) => ({ ...s, grupo: g })));
  const atual = todas.find((s) => s.id === secao) || todas[0];
  const abrir = (id) => { setSecao(id); gravarSecao(id); };
  const temSecao = (id) => todas.some((s) => s.id === id);

  const perfil = !haAdmin ? "Acesso livre (sem administradores)"
    : ehAdmin ? "Administrador"
    : (() => { const n = normalizar(Array.isArray(eu?.bloqueios) ? eu.bloqueios : []).length;
        return n ? `Acesso restrito · ${n} ${n === 1 ? "item retirado" : "itens retirados"}` : "Acesso total"; })();

  return (
    <div className="view-pad cfg-pagina">
      <header className="cfg-cab">
        <span className="cfg-eyebrow">Configurações · ajustes do aplicativo</span>
        <h1 className="page-title">Configurações</h1>
        <p className="page-sub">Ajustes de todos os módulos, organizados pelo módulo a que pertencem.</p>
      </header>

      <section className="cfg-resumo" aria-label="Resumo">
        <div className="cfg-conta">
          <span className="cfg-avatar">{iniciais(eu?.nome || emailAtual)}</span>
          <div className="cfg-conta-txt">
            <span className="cfg-kpi-rot">Sua conta</span>
            <b>{eu?.nome || "Usuário sem cadastro"}</b>
            <span>{emailAtual || "—"}</span>
            <span className={`cfg-perfil${ehAdmin ? " admin" : ""}`}>
              {ehAdmin ? <ShieldCheck size={13} /> : <UserRound size={13} />} {perfil}
            </span>
          </div>
        </div>
        <button type="button" className="cfg-kpi" disabled={!temSecao("usuarios")} onClick={() => abrir("usuarios")}>
          <span className="cfg-kpi-rot">Usuários</span>
          <b>{usuarios.length}</b>
          <span>{admins} admin{admins === 1 ? "" : "s"}{semEmail ? ` · ${semEmail} sem e-mail` : ""}</span>
        </button>
        <button type="button" className="cfg-kpi" disabled={!temSecao("acessos")} onClick={() => abrir("acessos")}>
          <span className="cfg-kpi-rot">Acessos restritos</span>
          <b>{haAdmin ? restritos : "—"}</b>
          <span>{haAdmin ? `usuário${restritos === 1 ? "" : "s"} com itens retirados` : "sem administradores definidos"}</span>
        </button>
        <button type="button" className="cfg-kpi" disabled={!temSecao("partidos")} onClick={() => abrir("partidos")}>
          <span className="cfg-kpi-rot">Partidos</span>
          <b>{partidos.length}</b>
          <span className="cfg-espectro" aria-label={`Esquerda ${espectro.E}, Centro ${espectro.C}, Direita ${espectro.D}`}>
            {partidos.length > 0 && (
              <span className="cfg-espectro-barra">
                <i className="e" style={{ flex: espectro.E }} /><i className="c" style={{ flex: espectro.C }} /><i className="d" style={{ flex: espectro.D }} />
              </span>
            )}
            E {espectro.E} · C {espectro.C} · D {espectro.D}
          </span>
        </button>
        <button type="button" className="cfg-kpi" disabled={!temSecao("estrategia")} onClick={() => abrir("estrategia")}>
          <span className="cfg-kpi-rot">Listas da Estratégia</span>
          <b className="cfg-kpi-txt">{estrategiaPropria ? "Personalizadas" : "Padrão"}</b>
          <span>salvas neste navegador</span>
        </button>
      </section>

      {atual && (
        <div className="cfg-layout">
          <nav className="cfg-nav" aria-label="Seções das configurações">
            {visiveis.map((g) => (
              <div key={g.id} className="cfg-nav-grupo">
                <span className="cfg-nav-tit"><g.icone size={13} strokeWidth={1.9} /> {g.titulo}</span>
                {g.secoes.map((s) => (
                  <button key={s.id} type="button" className={`cfg-nav-item${atual.id === s.id ? " ativo" : ""}`}
                    aria-current={atual.id === s.id ? "page" : undefined} onClick={() => abrir(s.id)}>
                    <s.icone size={16} strokeWidth={1.8} />
                    <span>{s.titulo}</span>
                    {s.n != null && <em>{s.n}</em>}
                    <ChevronRight size={14} className="cfg-nav-seta" />
                  </button>
                ))}
              </div>
            ))}
          </nav>

          <section className="cfg-painel" aria-labelledby="cfg-painel-tit">
            <div className="cfg-painel-cab">
              <span className="cfg-painel-ic"><atual.icone size={18} strokeWidth={1.8} /></span>
              <div>
                <span className="cfg-painel-grupo">{atual.grupo.titulo}</span>
                <h2 id="cfg-painel-tit">{atual.titulo}</h2>
                <p>{atual.desc}</p>
              </div>
            </div>
            <div className="cfg-painel-corpo">{atual.corpo()}</div>
          </section>
        </div>
      )}
    </div>
  );
}
