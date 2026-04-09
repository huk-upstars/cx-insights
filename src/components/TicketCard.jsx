import { useState } from 'react'

const toFlag = code => code?.length === 2
  ? [...code.toUpperCase()].map(c => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)).join('')
  : ''

const IMPACT_LEFT  = { 1: '#34D399', 2: '#86EFAC', 3: '#FBBF24', 4: '#F87171', 5: '#E24B4A' }
const IMPACT_LABEL = { 1: 'поодинокий випадок', 2: 'кілька згадок', 3: 'регулярна тема', 4: 'масова проблема', 5: 'критично' }

const SENT_BG    = { Негативний: 'rgba(248,113,113,0.12)', Нейтральний: 'rgba(107,114,128,0.15)', Позитивний: 'rgba(74,222,128,0.12)' }
const SENT_TEXT  = { Негативний: '#FCA5A5', Нейтральний: '#9CA3AF', Позитивний: '#86EFAC' }
const STATUS_BG  = { Вирішено: 'rgba(74,222,128,0.12)', Відхилено: 'rgba(248,113,113,0.12)', Новий: 'rgba(251,191,36,0.12)' }
const STATUS_TXT = { Вирішено: '#86EFAC', Відхилено: '#FCA5A5', Новий: '#FDE68A' }

function Badge({ children, bg, color, filterKey, filterVal, filters, onBadgeFilter }) {
  const isActive = filterKey && filters && String(filters[filterKey]) === String(filterVal)
  const clickable = !!filterKey
  return (
    <span
      onClick={clickable ? () => onBadgeFilter(filterKey, filterVal) : undefined}
      className={`badge${isActive ? ' badge--active' : ''}`}
      style={{
        background: isActive ? 'rgba(139,92,246,0.25)' : bg,
        color: isActive ? '#C4B5FD' : color,
        cursor: clickable ? 'pointer' : 'default',
        outline: isActive ? '0.5px solid rgba(139,92,246,0.6)' : 'none',
      }}
    >
      {children}
    </span>
  )
}

function ImpactDots({ prio, filters, onBadgeFilter }) {
  if (!prio) return null
  const n = Number(prio)
  if (!n) return null
  const color = IMPACT_LEFT[n] || '#6B7280'
  const isActive = filters && String(filters.prio) === String(prio)
  return (
    <span
      className={`badge impact-dots${isActive ? ' badge--active' : ''}`}
      onClick={() => onBadgeFilter('prio', prio)}
      style={{
        cursor: 'pointer',
        background: isActive ? 'rgba(139,92,246,0.25)' : 'transparent',
        outline: isActive ? '0.5px solid rgba(139,92,246,0.6)' : 'none',
        display: 'inline-flex', alignItems: 'center', gap: 4,
      }}
    >
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{
          width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
          background: i <= n ? color : 'rgba(255,255,255,0.12)',
        }} />
      ))}
      <span style={{ fontSize: 11, color: '#8B90A0', marginLeft: 2 }}>{IMPACT_LABEL[n]}</span>
    </span>
  )
}

export default function TicketCard({ ticket, typeCount = 0, activeType, onTypeFilter, onReset, filters = {}, onBadgeFilter = () => {} }) {
  const [commentOpen, setCommentOpen] = useState(false)
  const isActive = activeType === ticket.type
  const bp = { filters, onBadgeFilter }
  const borderColor = IMPACT_LEFT[Number(ticket.prio)] || '#555'

  return (
    <div className="ticket-card" style={{ borderLeftColor: borderColor }}>
      <div className="card-badges">
        <Badge bg="rgba(255,255,255,0.06)" color="var(--muted)" filterKey="date" filterVal={ticket.date} {...bp}>{ticket.date}</Badge>
        {ticket.url && ticket.url !== '#' && (
          <Badge bg="rgba(255,255,255,0.06)" color="var(--muted)">#{ticket.url.match(/(\d+)\/?$/)?.[1]}</Badge>
        )}
        <Badge bg="rgba(96,165,250,0.12)" color="#93C5FD" filterKey="proj" filterVal={ticket.proj} {...bp}>{ticket.proj}</Badge>
        {ticket.country && (
          <Badge bg="rgba(255,255,255,0.06)" color="var(--muted)" filterKey="country" filterVal={ticket.country} {...bp}>{toFlag(ticket.country)} {ticket.country}</Badge>
        )}
        <Badge bg="rgba(167,139,250,0.12)" color="#C4B5FD" filterKey="cat" filterVal={ticket.cat} {...bp}>{ticket.cat}</Badge>
        <Badge bg={SENT_BG[ticket.sent]} color={SENT_TEXT[ticket.sent]} filterKey="sent" filterVal={ticket.sent} {...bp}>{ticket.sent}</Badge>
        {ticket.team && (
          <Badge bg="rgba(52,211,153,0.1)" color="#6EE7B7" filterKey="team" filterVal={ticket.team} {...bp}>{ticket.team}</Badge>
        )}
        <ImpactDots prio={ticket.prio} filters={filters} onBadgeFilter={onBadgeFilter} />
        <Badge bg={STATUS_BG[ticket.status]} color={STATUS_TXT[ticket.status]} filterKey="status" filterVal={ticket.status} {...bp}>{ticket.status}</Badge>
      </div>
      <div className="client-msg">"{ticket.msg}"</div>
      <div className="insight-text">{ticket.insight}</div>
      {ticket.result && (
        <div className="internal-comment">
          <button className="internal-comment-toggle" onClick={() => setCommentOpen(o => !o)}>
            Internal comment {commentOpen ? '▲' : '▼'}
          </button>
          {commentOpen && <div className="result-text">{ticket.result}</div>}
        </div>
      )}
      <div className="card-actions">
        {isActive
          ? <span className="similar-badge active" onClick={onReset}>✕ Скасувати фільтр</span>
          : <span className="similar-badge" onClick={() => onTypeFilter(ticket.type)}>{typeCount} схожих тікетів →</span>
        }
        {ticket.url && ticket.url !== '#' && <a href={ticket.url} target="_blank" rel="noreferrer" className="ticket-link">Відкрити тікет →</a>}
      </div>
      <div className="card-footer">{ticket.agent} · {ticket.channel} · {ticket.platform}</div>
    </div>
  )
}
