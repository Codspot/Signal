import { useEffect, useMemo, useRef, useState } from 'react'
import ForceGraph3D from 'react-force-graph-3d'
import SpriteText from 'three-spritetext'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8006'

// Properties worth showing in the detail panel, in display order.
const DETAIL_KEYS = [
  // identity
  'name', 'title', 'logline', 'subtitle', 'key', 'relation', 'topic',
  // the why / how / caught
  'category', 'kind', 'human_truth', 'pressure', 'reads_as', 'how_it_reads',
  'needs_gap', 'tempting_wrong', 'breaks_lie', 'how_it_works', 'reveal_line',
  // material
  'carries', 'proves', 'example', 'surface', 'schema_path', 'schema_field',
  'required', 'empty_smell', 'gates', 'code_source', 'variation',
  // people + misdirection
  'persona_seed', 'typical_alibi', 'guilty_fit', 'innocent_use', 'pattern',
  'defuse', 'why_it_works', 'misdirects_to',
  // plot
  'chain', 'beats', 'how', 'where_it_lands', 'surfaces', 'suspect_roles',
  'red_herrings', 'twist', 'difficulty', 'est_minutes', 'status', 'used_by',
  // world
  'world', 'currency', 'names', 'texture', 'institutions', 'art_notes', 'use_when',
  // craft
  'rule', 'why', 'good', 'bad', 'fairness', 'authoring_note', 'overuse_warning',
  // meta
  'locale_fit', 'hides_in', 'source', 'notes', 'tags', 'id',
]

const KEY_LABEL = {
  human_truth: 'the human truth',
  how_it_reads: 'how it reads',
  needs_gap: 'what the killer needs',
  tempting_wrong: 'tempting wrong answers',
  breaks_lie: 'breaks the lie',
  how_it_works: 'how it works',
  reveal_line: 'reveal line',
  empty_smell: 'smells empty when',
  schema_path: 'case schema path',
  schema_field: 'case schema field',
  persona_seed: 'persona seed',
  typical_alibi: 'typical alibi',
  guilty_fit: 'fit as culprit',
  innocent_use: 'use when innocent',
  why_it_works: 'why it works',
  where_it_lands: 'lands in',
  est_minutes: 'est. minutes',
  authoring_note: 'authoring note',
  overuse_warning: 'do not overuse',
  locale_fit: 'fits locales',
  hides_in: 'hides in',
  chain: 'the breadcrumb chain',
  use_when: 'use when',
  art_notes: 'art notes',
}

// Structural nodes: bigger spheres + a floating text label.
const BIG = new Set(['Archetype', 'Case', 'Motive', 'Method', 'Surface'])

export default function App() {
  const fgRef = useRef()
  const [data, setData] = useState({ nodes: [], links: [] })
  const [labels, setLabels] = useState({})
  const [hidden, setHidden] = useState(new Set())
  const [selected, setSelected] = useState(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState(null)
  // ForceGraph3D needs explicit pixel dimensions — without them its WebGL
  // canvas collapses to ~0 and the scene renders blank.
  const [dims, setDims] = useState({ w: window.innerWidth, h: window.innerHeight })

  useEffect(() => {
    const onResize = () => setDims({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    fetch(`${API}/graph?limit=4000`)
      .then((r) => r.json())
      .then(setData)
      .catch((e) => setError(String(e)))
    fetch(`${API}/labels`)
      .then((r) => r.json())
      .then(setLabels)
      .catch(() => {})
  }, [])

  // Push the nodes apart once the graph is mounted. Without a strong charge
  // and a real link distance the whole graph collapses onto the origin.
  useEffect(() => {
    const fg = fgRef.current
    if (!fg || !data.nodes.length) return
    fg.d3Force('charge')?.strength(-140)
    fg.d3Force('link')?.distance(40)
    fg.d3ReheatSimulation?.()
  }, [data])

  const toggle = (label) => {
    setHidden((prev) => {
      const next = new Set(prev)
      next.has(label) ? next.delete(label) : next.add(label)
      return next
    })
  }

  // Build the graph objects ONCE per (data, hidden) change. Critically we do
  // NOT rebuild them when `query` changes — recreating node objects resets the
  // force simulation every keystroke, which leaves every node stuck at the
  // origin (the "one dot in the middle" bug). Search is a paint-time flag.
  const view = useMemo(() => {
    const nodes = data.nodes.filter((n) => !hidden.has(n.label))
    const ids = new Set(nodes.map((n) => n.id))
    const links = data.links.filter((l) => {
      const s = typeof l.source === 'object' ? l.source.id : l.source
      const t = typeof l.target === 'object' ? l.target.id : l.target
      return ids.has(s) && ids.has(t)
    })
    return { nodes, links }
  }, [data, hidden])

  const q = query.trim().toLowerCase()
  const isMatch = (n) =>
    !q ||
    n.name?.toLowerCase().includes(q) ||
    n.label?.toLowerCase().includes(q) ||
    JSON.stringify(n.props ?? {}).toLowerCase().includes(q)

  const matchCount = q ? view.nodes.filter(isMatch).length : null

  useEffect(() => {
    if (!q) return
    const hit = view.nodes.find((n) => isMatch(n) && n.x !== undefined)
    if (hit) focus(hit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const focus = (node) => {
    setSelected(node)
    const d = 90
    const r = 1 + d / Math.hypot(node.x || 1, node.y || 1, node.z || 1)
    fgRef.current?.cameraPosition(
      { x: (node.x || 0) * r, y: (node.y || 0) * r, z: (node.z || 0) * r },
      node,
      900,
    )
  }

  // Everything the selected node wires to — for a case designer this IS the
  // useful part: an Archetype's motive, method, tell, cast and herrings.
  const edgesOf = (node) => {
    if (!node) return []
    const id = (v) => (typeof v === 'object' ? v.id : v)
    const byId = Object.fromEntries(view.nodes.map((n) => [n.id, n]))
    return view.links
      .filter((l) => id(l.source) === node.id || id(l.target) === node.id)
      .map((l) => {
        const out = id(l.source) === node.id
        const other = byId[out ? id(l.target) : id(l.source)]
        return other ? { rel: l.type, out, other, note: l.note } : null
      })
      .filter(Boolean)
  }

  return (
    <div className="app">
      <div className="panel" id="controls">
        <h1>Case Bank</h1>
        <p className="sub">
          SIGNAL case-design graph · motive · method · the tell · surfaces
        </p>

        <input
          className="search"
          placeholder="Search motives, methods, tells, archetypes…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {Object.entries(labels).map(([label, meta]) => (
          <div
            key={label}
            className={`legend-item ${hidden.has(label) ? 'off' : ''}`}
            onClick={() => toggle(label)}
          >
            <span className="dot" style={{ background: meta.color }} />
            <span>{label}</span>
            <span className="count">{meta.count}</span>
          </div>
        ))}

        {error && (
          <p className="empty" style={{ marginTop: 12 }}>
            API unreachable.<br />Start it with:<br />
            <code>docker compose up -d</code>
          </p>
        )}
      </div>

      <div className="panel" id="detail">
        {selected ? (
          <>
            <span className="badge" style={{ background: selected.color }}>
              {selected.label}
            </span>
            <h2>{selected.name}</h2>
            {DETAIL_KEYS.filter(
              (k) => selected.props?.[k] !== undefined && selected.props[k] !== '',
            ).map((k) => (
              <div className="prop" key={k}>
                <div className="k">{KEY_LABEL[k] || k.replace(/_/g, ' ')}</div>
                <div className="v">
                  {Array.isArray(selected.props[k])
                    ? selected.props[k].join(' · ')
                    : String(selected.props[k])}
                </div>
              </div>
            ))}
            {edgesOf(selected).length > 0 && (
              <div className="edges">
                <div className="k" style={{ marginBottom: 6 }}>connections</div>
                {edgesOf(selected).map((e, i) => (
                  <div className="edge" key={i}>
                    {e.out ? '→ ' : '← '}
                    <b>{e.rel.toLowerCase().replace(/_/g, ' ')}</b>{' '}
                    <span
                      style={{ color: e.other.color, cursor: 'pointer' }}
                      onClick={() => focus(e.other)}
                    >
                      {e.other.name}
                    </span>
                    {e.note ? ` — ${e.note}` : ''}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="empty">
            Click any node to inspect a motive, a method, the tell that breaks the
            lie, a surface, or a whole plot archetype.
            <br />
            <br />
            Start with an orange <b>Archetype</b> node — it wires to everything a
            case needs. Click a legend entry to show/hide a layer. Drag to rotate,
            scroll to zoom.
          </p>
        )}
      </div>

      <div className="hint">
        {view.nodes.length} nodes · {view.links.length} links
        {matchCount !== null &&
          ` · ${matchCount} match${matchCount === 1 ? '' : 'es'} for "${query.trim()}"`}
      </div>

      <ForceGraph3D
        ref={fgRef}
        graphData={view}
        width={dims.w}
        height={dims.h}
        backgroundColor="#0a0a0f"
        showNavInfo={false}
        nodeLabel={(n) => `${n.label}: ${n.name}`}
        nodeColor={(n) => (q && !isMatch(n) ? '#2a2a34' : n.color)}
        nodeVal={(n) => (BIG.has(n.label) ? 6 : 2)}
        nodeResolution={8}
        nodeOpacity={0.95}
        linkColor={() => 'rgba(212,201,168,0.25)'}
        linkWidth={0.5}
        linkDirectionalParticles={view.links.length > 600 ? 0 : 1}
        linkDirectionalParticleWidth={1.4}
        linkDirectionalParticleSpeed={0.006}
        warmupTicks={20}
        cooldownTicks={120}
        onNodeClick={focus}
        onEngineStop={() => fgRef.current?.zoomToFit(700, 80)}
        nodeThreeObjectExtend={true}
        nodeThreeObject={(n) => {
          // Float a text label above only the structural nodes. Returning
          // undefined (not null) with Extend=true keeps the default sphere.
          if (!BIG.has(n.label)) return undefined
          const s = new SpriteText(n.name)
          s.color = q && !isMatch(n) ? '#3a3a44' : n.color
          s.textHeight = n.label === 'Archetype' ? 4 : 2.6
          s.position.y = 9
          return s
        }}
      />
    </div>
  )
}
