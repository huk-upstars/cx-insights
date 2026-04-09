const PROJECTS   = ['Thor', 'Alpa', 'Vegas', 'Bond', 'King']
const SENTIMENTS = ['Негативний', 'Нейтральний', 'Позитивний']
const CATEGORIES = ['Доступ до сайту', 'Cashier / Payments', 'Акаунт / Профіль', 'Feature Request', 'Бонуси', 'VIP club', 'Casino / Slots', 'PWA / App', 'Інше']
const TEAMS      = ['Product', 'Payments', 'Payments B2B', 'VIP Service', 'UX', 'Risk', 'PR']

export default function FilterBar({ filters, onChange, count }) {
  const set = key => e => onChange({ ...filters, [key]: e.target.value })
  return (
    <div className="filter-bar">
      <input value={filters.search} onChange={set('search')} placeholder="Пошук..." className="filter-search" />
      <select value={filters.proj} onChange={set('proj')}>
        <option value="">Всі проекти</option>
        {PROJECTS.map(v => <option key={v}>{v}</option>)}
      </select>
      <select value={filters.sent} onChange={set('sent')}>
        <option value="">Всі тональності</option>
        {SENTIMENTS.map(v => <option key={v} value={v}>{v}</option>)}
      </select>
      <select value={filters.cat} onChange={set('cat')}>
        <option value="">Всі категорії</option>
        {CATEGORIES.map(v => <option key={v}>{v}</option>)}
      </select>
      <select value={filters.team} onChange={set('team')}>
        <option value="">Всі команди</option>
        {TEAMS.map(v => <option key={v}>{v}</option>)}
      </select>
      <span className="filter-count">{count} тікетів</span>
    </div>
  )
}
