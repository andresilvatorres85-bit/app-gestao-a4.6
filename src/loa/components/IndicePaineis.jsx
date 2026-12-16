import { useEffect, useRef, useState } from 'react'

// Índice "Ir para": um chip por painel da subaba aberta (os títulos h2 dos
// .painel-grafico), com rolagem direta até ele e destaque do painel em vista.
// Lê os painéis do próprio DOM, então vale para todas as subabas sem
// configuração. Some quando a subaba tem menos de três painéis.
export default function IndicePaineis({ raizRef, chave }) {
  const [itens, setItens] = useState([])
  const [ativo, setAtivo] = useState(null)
  const visiveis = useRef(new Map())

  useEffect(() => {
    const raiz = raizRef.current
    if (!raiz) return undefined
    let pendente = 0
    const ler = () => {
      const paineis = [...raiz.querySelectorAll('.painel-grafico')]
        .filter((el) => !el.closest('.folha-pdf'))
        .map((el, i) => {
          const h2 = el.querySelector('h2')
          const titulo = (h2?.textContent || '').trim()
          if (!titulo) return null
          if (!el.id) el.id = `painel-${chave}-${i}`
          return { id: el.id, titulo }
        })
        .filter(Boolean)
      setItens((ant) => (JSON.stringify(ant) === JSON.stringify(paineis) ? ant : paineis))
    }
    const agendar = () => { cancelAnimationFrame(pendente); pendente = requestAnimationFrame(ler) }
    ler()
    const mo = new MutationObserver(agendar)
    mo.observe(raiz, { childList: true, subtree: true })
    return () => { mo.disconnect(); cancelAnimationFrame(pendente) }
  }, [raizRef, chave])

  // painel em vista: o mais alto entre os que cruzam o terço superior da tela
  useEffect(() => {
    if (itens.length < 3) return undefined
    visiveis.current = new Map()
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (e.isIntersecting) visiveis.current.set(e.target.id, e.boundingClientRect.top)
        else visiveis.current.delete(e.target.id)
      }
      const primeiro = [...visiveis.current.entries()].sort((a, b) => a[1] - b[1])[0]
      if (primeiro) setAtivo(primeiro[0])
    }, { rootMargin: '-20% 0px -60% 0px' })
    for (const it of itens) { const el = document.getElementById(it.id); if (el) io.observe(el) }
    return () => io.disconnect()
  }, [itens])

  if (itens.length < 3) return null
  return (
    <nav className="indice-paineis" aria-label="Ir para o painel">
      <span className="indice-rotulo">Ir para</span>
      <div className="indice-chips">
        {itens.map((it) => (
          <button key={it.id} type="button" className={`indice-chip${ativo === it.id ? ' ativo' : ''}`}
            aria-current={ativo === it.id ? 'true' : undefined}
            onClick={() => document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
            {it.titulo.length > 38 ? `${it.titulo.slice(0, 36)}…` : it.titulo}
          </button>
        ))}
      </div>
    </nav>
  )
}
