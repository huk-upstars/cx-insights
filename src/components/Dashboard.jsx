import { useState } from 'react'
import TrendChart from './TrendChart'

const PROJECTS = ['Thor', 'Alpa', 'Vegas', 'Bond', 'King']

// ── helpers ──────────────────────────────────────────────────────────────────

function countBy(arr, key) {
  const map = {}
  arr.forEach(r => {
    const v = (r[key] ?? '').toString().trim()
    if (v) map[v] = (map[v] || 0) + 1
  })
  return Object.entries(map).sort((a, b) => b[1] - a[1])
}

// ── KPI card ─────────────────────────────────────────────────────────────────

function KpiCard({ label, value, hint, accent }) {
  return (
    <div className="kpi-card">
      <div className="kpi-value" style={{ color: accent || 'var(--text)' }}>{value}</div>
      <div className="kpi-label">{label}</div>
      {hint && <div className="kpi-hint">{hint}</div>}
    </div>
  )
}

// ── horizontal bar chart ──────────────────────────────────────────────────────

const SENT_COLOR  = { Негативний: '#F87171', Нейтральний: '#6B7280', Позитивний: '#4ADE80' }
const STATUS_COLOR = { Вирішено: '#4ADE80', Новий: '#FBBF24', Відхилено: '#F87171', 'Передано команді': '#60A5FA', 'В роботі': '#A78BFA' }
const PROJ_COLOR   = { Thor: '#60A5FA', Alpa: '#F472B6', Vegas: '#FBBF24', Bond: '#34D399', King: '#A78BFA' }

function HBarChart({ title, data, maxRows = 10, colorMap, defaultColor = '#8B5CF6', onFilter, activeFilter }) {
  const rows = data.slice(0, maxRows)
  const max = rows[0]?.[1] || 1
  return (
    <div className="chart-card">
      <div className="chart-title">{title}</div>
      <div className="hbar-list">
        {rows.map(([label, count]) => {
          const pct = (count / max) * 100
          const color = colorMap?.[label] || defaultColor
          const isActive = activeFilter === label
          return (
            <div key={label} className={`hbar-row${isActive ? ' hbar-row--active' : ''}`}
              onClick={() => onFilter?.(label)} style={{ cursor: onFilter ? 'pointer' : 'default' }}>
              <div className="hbar-label" title={label}>{label}</div>
              <div className="hbar-track">
                <div className="hbar-fill" style={{ width: `${pct}%`, background: color, opacity: isActive ? 1 : 0.75 }} />
              </div>
              <div className="hbar-count">{count}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── donut chart ───────────────────────────────────────────────────────────────

function DonutChart({ title, data, colorMap, defaultColor = '#8B5CF6' }) {
  const total = data.reduce((s, [, v]) => s + v, 0)
  const R = 52, cx = 70, cy = 70, stroke = 18
  let angle = -Math.PI / 2
  const arcs = data.map(([label, count]) => {
    const slice = (count / total) * 2 * Math.PI
    const x1 = cx + R * Math.cos(angle)
    const y1 = cy + R * Math.sin(angle)
    angle += slice
    const x2 = cx + R * Math.cos(angle)
    const y2 = cy + R * Math.sin(angle)
    const large = slice > Math.PI ? 1 : 0
    return { label, count, x1, y1, x2, y2, large, color: colorMap?.[label] || defaultColor }
  })
  return (
    <div className="chart-card chart-card--donut">
      <div className="chart-title">{title}</div>
      <div className="donut-wrap">
        <svg width="140" height="140" viewBox="0 0 140 140">
          {arcs.map(a => (
            <path key={a.label} fill="none" stroke={a.color} strokeWidth={stroke}
              strokeOpacity={0.85}
              d={`M ${a.x1} ${a.y1} A ${R} ${R} 0 ${a.large} 1 ${a.x2} ${a.y2}`} />
          ))}
          <text x={cx} y={cy - 6} textAnchor="middle" fontSize={20} fontWeight="600" fill="var(--text)">{total}</text>
          <text x={cx} y={cy + 12} textAnchor="middle" fontSize={10} fill="var(--muted)">тікетів</text>
        </svg>
        <div className="donut-legend">
          {arcs.map(a => (
            <div key={a.label} className="donut-legend-item">
              <span className="donut-dot" style={{ background: a.color }} />
              <span className="donut-legend-label">{a.label}</span>
              <span className="donut-legend-count">{Math.round(a.count / total * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export default function Dashboard({ tickets, highlight, onTypeClick }) {
  const allTabs = [...new Set(tickets.map(t => t._tab).filter(Boolean))]
  const [proj, setProj] = useState('all')
  const [week, setWeek] = useState('all')

  const data = tickets.filter(t => {
    if (proj !== 'all' && t.proj !== proj) return false
    if (week !== 'all' && t._tab !== week) return false
    return true
  })

  if (!data.length) return <div className="empty-state">Завантаження даних…</div>

  const total   = data.length
  const negPct  = Math.round(data.filter(t => t.sent === 'Негативний').length / total * 100)
  const resPct  = Math.round(data.filter(t => t.status === 'Вирішено').length / total * 100)

  const bySent   = countBy(data, 'sent')
  const byStatus = countBy(data, 'status')
  const byType   = countBy(data, 'type')
  const byProj   = countBy(data, 'proj')
  const byTeam   = countBy(data, 'team')
  const byGeo    = countBy(data, 'country')
  const byCat    = countBy(data, 'cat')

  return (
    <div className="dashboard">

      {/* Filters */}
      <div className="insights-filters">
        <div className="seg-control">
          <button className={proj === 'all' ? 'seg-btn seg-btn--on' : 'seg-btn'} onClick={() => setProj('all')}>Всі</button>
          {PROJECTS.map(p => (
            <button key={p} className={proj === p ? 'seg-btn seg-btn--on' : 'seg-btn'} onClick={() => setProj(p)}>{p}</button>
          ))}
        </div>
        <div className="seg-control">
          <button className={week === 'all' ? 'seg-btn seg-btn--on' : 'seg-btn'} onClick={() => setWeek('all')}>Весь час</button>
          {allTabs.map(t => (
            <button key={t} className={week === t ? 'seg-btn seg-btn--on' : 'seg-btn'} onClick={() => setWeek(t)}>{t}</button>
          ))}
        </div>
        <span className="ins-count">{data.length} тікетів</span>
      </div>

      {/* KPI row */}
      <div className="kpi-row">
        <KpiCard label="Всього тікетів" value={total} />
        <KpiCard label="Негативних" value={`${negPct}%`}
          hint={`${data.filter(t => t.sent === 'Негативний').length} тікетів`}
          accent="#F87171" />
        <KpiCard label="Вирішено" value={`${resPct}%`}
          hint={`${data.filter(t => t.status === 'Вирішено').length} тікетів`}
          accent="#4ADE80" />
      </div>

      {/* Trend */}
      <TrendChart tickets={data} highlight={highlight} onTypeClick={onTypeClick} />

      {/* Charts grid */}
      <div className="charts-grid">
        <DonutChart title="Тональність" data={bySent} colorMap={SENT_COLOR} />
        <DonutChart title="Статус" data={byStatus} colorMap={STATUS_COLOR} />
        <HBarChart title="Топ-типи звернень" data={byType} maxRows={10} />
        <HBarChart title="За категорією" data={byCat} maxRows={8} defaultColor="#60A5FA" />
        <HBarChart title="За проектом" data={byProj} colorMap={PROJ_COLOR} />
        <HBarChart title="За країною" data={byGeo} defaultColor="#F472B6" />
        <HBarChart title="За командою" data={byTeam} defaultColor="#34D399" />
      </div>
    </div>
  )
}
