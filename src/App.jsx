import { useState, useEffect, useRef, useCallback } from 'react'
import { TICKETS as STATIC_TICKETS } from './data/tickets'
import { fetchTicketsFromSheets } from './utils/fetchSheets'
import Dashboard from './components/Dashboard'
import Insights from './components/Insights'
import FilterBar from './components/FilterBar'
import TicketCard from './components/TicketCard'
import './App.css'

const TABS = [
  { id: 'feed',      label: 'Crowd Voice'  },
  { id: 'analytics', label: 'CX Analytics' },
  { id: 'insights',  label: 'Insights'     },
]

export default function App() {
  const [tickets, setTickets] = useState(STATIC_TICKETS)
  const [loading, setLoading] = useState(false)
  const [sheetsError, setSheetsError] = useState(null)
  const [activeTab, setActiveTab] = useState('feed')
  const [zombie, setZombie] = useState(false)
  const [filters, setFilters] = useState({ search: '', proj: '', sent: '', cat: '', team: '', country: '', status: '', prio: '', date: '' })

  const handleBadgeFilter = (key, value) =>
    setFilters(f => ({ ...f, [key]: f[key] === String(value) ? '' : String(value) }))
  const [activeType, setActiveType] = useState('')
  const [chartHL, setChartHL] = useState('')

  useEffect(() => {
    if (!import.meta.env.VITE_SHEETS_ID) return
    setLoading(true)
    fetchTicketsFromSheets()
      .then(data => {
        const valid = data.filter(t => t.msg || t.proj || t.date)
        if (valid.length === 0) throw new Error('Таблиця порожня або недоступна')
        setTickets(valid)
        setLoading(false)
      })
      .catch(err => {
        console.error(err)
        setSheetsError(err.message)
        setLoading(false)
      })
  }, [])

  const PAGE = 20
  const [visibleCount, setVisibleCount] = useState(PAGE)
  const sentinelRef = useRef(null)

  const feedFilter = activeType || chartHL
  const handleChartClick = key => {
    if (!key) { setChartHL(''); return }
    setChartHL(p => p === key ? '' : key)
  }
  const handleTypeFilter = type => { setActiveType(type); setChartHL(type) }
  const resetType = () => { setActiveType(''); setChartHL('') }

  const handleGoToFeed = (key, value) => {
    setFilters(f => ({ ...f, [key]: value }))
    setActiveTab('feed')
  }

  useEffect(() => { setVisibleCount(PAGE) }, [filters, feedFilter])

  const loadMore = useCallback(() => setVisibleCount(n => n + PAGE), [])
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore() },
      { rootMargin: '200px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [loadMore, activeTab])

  const MONTHS = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }
  const parseDate = s => { const [d, m] = (s || '').split('-'); return new Date(2025, MONTHS[m] ?? 0, +d || 0) }

  const filtered = tickets.filter(d => {
    if (filters.proj    && d.proj              !== filters.proj)    return false
    if (filters.sent    && d.sent              !== filters.sent)    return false
    if (filters.cat     && d.cat               !== filters.cat)     return false
    if (filters.team    && d.team              !== filters.team)    return false
    if (filters.country && d.country           !== filters.country) return false
    if (filters.status  && d.status            !== filters.status)  return false
    if (filters.prio    && String(d.prio)      !== filters.prio)    return false
    if (filters.date    && d.date              !== filters.date)    return false
    if (feedFilter   && d.type !== feedFilter)    return false
    if (filters.search) {
      // normalize only visually identical Cyrillic↔Latin pairs
      const norm = s => s.toLowerCase()
        .replace(/[аa]/g, 'a').replace(/[сc]/g, 'c').replace(/[еe]/g, 'e')
        .replace(/[оo]/g, 'o').replace(/[рp]/g, 'p').replace(/[хx]/g, 'x')
      const hay = norm(Object.values(d).join(' '))
      if (!hay.includes(norm(filters.search))) return false
    }
    return true
  }).sort((a, b) => parseDate(b.date) - parseDate(a.date))

  return (
    <div className="app">
      {zombie && <div className="zombie-overlay" onClick={() => setZombie(false)}><img src="/zombie.jpeg" className="zombie-img" /></div>}
      <header className="app-header">
        <div className="app-title">
          <img src="/favicon.svg" alt="logo" className="app-logo" onClick={() => setZombie(true)} />
          <div>
          <h1>UP Crowd Voice</h1>
          <span className="subtitle">
            {loading
              ? 'Завантаження з Google Sheets…'
              : sheetsError
                ? `⚠ ${sheetsError}`
                : `${tickets.length} тікетів`}
          </span>
          </div>
        </div>
        <nav className="tabs">
          {TABS.map(t => (
            <button key={t.id} className={`tab${activeTab === t.id ? ' tab--active' : ''}`}
              onClick={() => setActiveTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {activeTab === 'analytics' && (
        <Dashboard tickets={tickets} highlight={chartHL} onTypeClick={handleChartClick} />
      )}

      {activeTab === 'insights' && (
        <Insights tickets={tickets} onGoToFeed={handleGoToFeed} />
      )}

      {activeTab === 'feed' && (
        <>
          {feedFilter && (
            <div className="active-filter-banner">
              <span className="banner-label">Фільтр: «{feedFilter}»</span>
              <span className="banner-count">— {filtered.length} тікетів</span>
              <button className="banner-reset" onClick={resetType}>← До всієї ленти</button>
            </div>
          )}
          <FilterBar filters={filters} onChange={setFilters} count={filtered.length} />
          <div className="feed">
            {filtered.length === 0 && <div className="empty-state">Нічого не знайдено</div>}
            {filtered.slice(0, visibleCount).map((ticket, i) => (
              <TicketCard key={i} ticket={ticket}
                typeCount={tickets.filter(t => t.type === ticket.type).length}
                activeType={feedFilter} onTypeFilter={handleTypeFilter} onReset={resetType}
                filters={filters} onBadgeFilter={handleBadgeFilter} />
            ))}
            {visibleCount < filtered.length && <div ref={sentinelRef} className="feed-sentinel" />}
          </div>
        </>
      )}
    </div>
  )
}
