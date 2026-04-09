import { useState, useEffect, useRef } from 'react'

const PROJECTS = ['Thor', 'Alpa', 'Vegas', 'Bond', 'King']

const TYPE_ICON = { problem: '⚠', risk: '🔴', opportunity: '💡', trend: '📈' }
const TYPE_COLOR = {
  problem:     { bg: 'rgba(248,113,113,0.08)',  border: 'rgba(248,113,113,0.25)',  text: '#FCA5A5' },
  risk:        { bg: 'rgba(251,191,36,0.08)',   border: 'rgba(251,191,36,0.25)',   text: '#FDE68A' },
  opportunity: { bg: 'rgba(74,222,128,0.08)',   border: 'rgba(74,222,128,0.25)',   text: '#86EFAC' },
  trend:       { bg: 'rgba(96,165,250,0.08)',   border: 'rgba(96,165,250,0.25)',   text: '#93C5FD' },
}
const PRIORITY_LABEL = { high: 'Високий', medium: 'Середній', low: 'Низький' }
const PRIORITY_COLOR = { high: '#F87171', medium: '#FBBF24', low: '#6B7280' }

const DEMO_INSIGHTS = [
  {
    title: 'Domain blocking — головна причина звернень',
    body: 'Блокування домену становить 23% всіх тікетів (≈18 звернень за тиждень). Гравці з AU та CA найбільш постраждалі. Надання дзеркал вирішує проблему миттєво, але не усуває першопричину.',
    type: 'problem', priority: 'high', count: 18,
    ticketFilter: { key: 'type', value: 'Domain is blocked' },
  },
  {
    title: 'Затримки виводів підривають лояльність',
    body: '8 тікетів за тиждень пов\'язані із затримками виводів. Гравці з 2+ роками активності прямо вказують на погіршення швидкості обробки — це сигнал ризику відтоку лояльної аудиторії.',
    type: 'risk', priority: 'high', count: 8,
    ticketFilter: { key: 'type', value: 'Затримка виводу' },
  },
  {
    title: 'Thor генерує 44% від усіх звернень',
    body: 'Проект Thor домінує за обсягом тікетів (34 з 78). Переважна більшість — технічні проблеми доступу та платежів. Варто перевірити чи відповідає навантаження можливостям команди підтримки.',
    type: 'trend', priority: 'medium', count: 34,
    ticketFilter: { key: 'proj', value: 'Thor' },
  },
  {
    title: 'Реферальна система — незакритий попит',
    body: '3+ гравці на тиждень шукають реферальний код, якого не існує. Повторюваний патерн свідчить про органічний інтерес до реферальної програми — потенційний growth-інструмент.',
    type: 'opportunity', priority: 'medium', count: 3,
    ticketFilter: { key: 'type', value: 'Referal Link' },
  },
  {
    title: '35% тікетів залишаються у статусі "Новий"',
    body: '59 з 78 тікетів мають статус "Новий" без призначеного виконавця. Це ускладнює відстеження та може призводити до пропущених звернень. Потрібен процес тріажу.',
    type: 'risk', priority: 'medium', count: 59,
    ticketFilter: { key: 'status', value: 'Новий' },
  },
  {
    title: 'Команда Product перевантажена',
    body: 'Product-команда отримує 60% всіх ескалацій (47 тікетів), з яких більшість — повторювані проблеми з доступом і платежами. Частину можна вирішити через FAQ або автоматичні відповіді.',
    type: 'problem', priority: 'medium', count: 47,
    ticketFilter: { key: 'team', value: 'Product' },
  },
  {
    title: 'Негативні тікети концентруються в AU',
    body: 'Австралія генерує найбільший обсяг негативних звернень. Проблеми з доступом до сайту та платіжні труднощі — основні драйвери. Локалізована комунікація може знизити градус негативу.',
    type: 'trend', priority: 'low', count: 27,
    ticketFilter: { key: 'sent', value: 'Негативний' },
  },
]

function countBy(arr, key) {
  const map = {}
  arr.forEach(r => { const v = r[key] || ''; if (v) map[v] = (map[v] || 0) + 1 })
  return Object.entries(map).sort((a, b) => b[1] - a[1])
}

function buildPrompt(tickets, proj, week) {
  const filterDesc = [
    proj !== 'all' ? `Проект: ${proj}` : 'Всі проекти',
    week !== 'all' ? `Тиждень: ${week}` : 'Весь час',
  ].join(' | ')

  const topTypes   = countBy(tickets, 'type').slice(0, 10).map(([k, v]) => `${k}: ${v}`).join(', ')
  const sentiments = countBy(tickets, 'sent').map(([k, v]) => `${k}: ${v}`).join(', ')
  const projects   = countBy(tickets, 'proj').map(([k, v]) => `${k}: ${v}`).join(', ')
  const teams      = countBy(tickets, 'team').slice(0, 6).map(([k, v]) => `${k}: ${v}`).join(', ')

  const samples = tickets.slice(0, 40).map(t =>
    `[${t.proj}|${t.date}|${t.type}|${t.sent}] "${t.msg?.slice(0, 80)}"`
  ).join('\n')

  return `Ти CX-аналітик онлайн-казино. Проаналізуй тікети підтримки і дай структуровані інсайти.

ФІЛЬТР: ${filterDesc}
ТІКЕТІВ: ${tickets.length}

РОЗПОДІЛ:
Топ-типи: ${topTypes}
Sentiment: ${sentiments}
Проекти: ${projects}
Команди: ${teams}

ПРИКЛАДИ (перші 40):
${samples}

Поверни JSON-масив з 5–7 інсайтів без markdown-обгортки:
[{
  "title": "коротка назва до 8 слів",
  "body": "2–3 речення аналізу з конкретними числами",
  "type": "problem"|"risk"|"opportunity"|"trend",
  "ticketFilter": {"key": "type"|"cat"|"proj"|"sent"|"status", "value": "..."},
  "count": <число тікетів яких стосується>,
  "priority": "high"|"medium"|"low"
}]`
}

export default function Insights({ tickets, onGoToFeed }) {
  const allTabs = [...new Set(tickets.map(t => t._tab).filter(Boolean))]

  const [proj, setProj]         = useState('all')
  const [week, setWeek]         = useState('all')
  const [insights, setInsights] = useState(DEMO_INSIGHTS)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState(null)
  const abortRef                = useRef(null)

  const filtered = tickets.filter(t => {
    if (proj !== 'all' && t.proj !== proj) return false
    if (week !== 'all' && t._tab !== week) return false
    return true
  })

  useEffect(() => {
    if (!filtered.length) return
    generate(filtered, proj, week)
  }, [proj, week, tickets.length])

  async function generate(data, p, w) {
    abortRef.current?.abort()
    abortRef.current = new AbortController()
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/anthropic/v1/messages', {
        signal: abortRef.current.signal,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': import.meta.env.VITE_ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1500,
          messages: [{ role: 'user', content: buildPrompt(data, p, w) }],
        }),
      })

      const json = await res.json()

      if (json.error) throw new Error(json.error.message || JSON.stringify(json.error))

      const text = json.content?.find(b => b.type === 'text')?.text || ''
      if (!text) throw new Error('Порожня відповідь від API')

      const match = text.match(/\[[\s\S]*\]/)
      if (!match) throw new Error('Claude повернув некоректний формат:\n' + text.slice(0, 200))

      const parsed = JSON.parse(match[0])
      setInsights(parsed)
    } catch (e) {
      if (e.name !== 'AbortError') { console.error(e); setInsights(DEMO_INSIGHTS); setError(e.message) }
    }
    setLoading(false)
  }

  return (
    <div className="insights-page">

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
        <span className="ins-count">{filtered.length} тікетів</span>
      </div>

      {/* Content */}
      {loading && (
        <div className="ins-loading">
          <div className="ins-spinner" />
          Аналізую {filtered.length} тікетів…
        </div>
      )}

      {error && <div className="ins-error">Помилка: {error}</div>}

      {!loading && insights.length > 0 && (
        <div className="ins-grid">
          {insights.map((ins, i) => {
            const style = TYPE_COLOR[ins.type] || TYPE_COLOR.trend
            return (
              <div key={i} className="ins-card" style={{ background: style.bg, border: `0.5px solid ${style.border}` }}>
                <div className="ins-card-header">
                  <span className="ins-type-icon">{TYPE_ICON[ins.type] || '•'}</span>
                  <span className="ins-title">{ins.title}</span>
                  {ins.priority && (
                    <span className="ins-priority" style={{ color: PRIORITY_COLOR[ins.priority] }}>
                      {PRIORITY_LABEL[ins.priority]}
                    </span>
                  )}
                </div>
                <p className="ins-body">{ins.body}</p>
                <div className="ins-card-footer">
                  {ins.count > 0 && <span className="ins-badge">{ins.count} тікетів</span>}
                  {ins.ticketFilter?.key && ins.ticketFilter?.value && (
                    <button className="ins-link" onClick={() => onGoToFeed(ins.ticketFilter.key, ins.ticketFilter.value)}>
                      Переглянути тікети →
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {!loading && !error && insights.length === 0 && (
        <div className="empty-state">Оберіть фільтри для генерації інсайтів</div>
      )}
    </div>
  )
}
