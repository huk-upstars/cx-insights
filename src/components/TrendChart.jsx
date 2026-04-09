const PALETTE = ['#F87171','#60A5FA','#FBBF24','#34D399','#F472B6','#A78BFA','#FB923C','#22D3EE']

export default function TrendChart({ tickets = [], highlight, onTypeClick }) {
  const DATES = [...new Set(tickets.map(r => r.date))].sort()

  // compute top 5 types dynamically from current tickets
  const typeCounts = {}
  tickets.forEach(t => { if (t.type) typeCounts[t.type] = (typeCounts[t.type] || 0) + 1 })
  const TOP_TYPES = Object.entries(typeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([key], i) => ({ key, color: PALETTE[i] }))

  const W = 700, H = 160, PL = 30, PR = 12, PT = 14, PB = 32
  const iW = W - PL - PR, iH = H - PT - PB
  const matrix = DATES.map(d => TOP_TYPES.map(t => tickets.filter(r => r.date === d && r.type === t.key).length))
  const maxV = Math.max(...matrix.flat(), 1)
  const toX = i => DATES.length < 2 ? PL + iW / 2 : PL + i * (iW / (DATES.length - 1))
  const toY = v => PT + iH - (v / maxV) * iH
  const ticks = [0, Math.round(maxV / 2), maxV]
  const labelStep = Math.ceil(DATES.length / 7)

  return (
    <div className="trend-chart">
      <div className="trend-header">
        <span className="section-label">Динаміка топ-проблем</span>
        <span className="hint-text">Клік на лінію → фільтр ленти</span>
      </div>
      <div className="legend">
        {TOP_TYPES.map(t => {
          const active = !highlight || highlight === t.key
          return (
            <span key={t.key} className="legend-item" onClick={() => onTypeClick(t.key)}
              style={{ opacity: active ? 1 : 0.4, fontWeight: highlight === t.key ? 500 : 400 }}>
              <span className="legend-dot" style={{ background: t.color }} />
              {t.key}
            </span>
          )
        })}
        {highlight && <span className="reset-link" onClick={() => onTypeClick('')}>× скинути</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block' }}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={PL} x2={W - PR} y1={toY(t)} y2={toY(t)} stroke="rgba(255,255,255,0.06)" strokeWidth={0.5} />
            <text x={PL - 4} y={toY(t) + 4} textAnchor="end" fontSize={10} fill="var(--hint)">{t}</text>
          </g>
        ))}
        {DATES.map((d, i) => i % labelStep === 0 && (
          <text key={d} x={toX(i)} y={H - 4} textAnchor="middle" fontSize={11} fill="var(--muted)">{d}</text>
        ))}
        {TOP_TYPES.map((t, ti) => {
          const active = !highlight || highlight === t.key
          const path = DATES.map((_, di) => `${di === 0 ? 'M' : 'L'}${toX(di)},${toY(matrix[di][ti])}`).join(' ')
          return (
            <g key={t.key} style={{ cursor: 'pointer' }} onClick={() => onTypeClick(t.key)}>
              <path d={path} fill="none" stroke={t.color} strokeWidth={active ? 2.5 : 1}
                strokeOpacity={active ? 1 : 0.2} strokeLinejoin="round" strokeLinecap="round" />
              {DATES.map((_, di) => {
                const cx = toX(di), cy = toY(matrix[di][ti]), val = matrix[di][ti]
                return (
                  <g key={di}>
                    <circle cx={cx} cy={cy} r={active ? 4 : 2.5} fill={t.color} fillOpacity={active ? 1 : 0.2} />
                    {active && val > 0 && <text x={cx} y={cy - 9} textAnchor="middle" fontSize={10} fill={t.color} fontWeight="500">{val}</text>}
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
