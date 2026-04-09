const SHEETS_ID   = import.meta.env.VITE_SHEETS_ID
const SHEETS_TABS = (import.meta.env.VITE_SHEETS_TABS || 'Sheet1').split(',').map(s => s.trim())

// Маппінг колонок Google Sheets → поля додатку
const COL_MAP = {
  'Дата':                                  'date',
  'Product':                               'proj',
  'GEO':                                   'country',
  'Канал':                                 'channel',
  'Категорія':                             'type',
  'Розділ продукту':                       'cat',
  'Sentiment':                             'sent',
  'Impact':                                'prio',
  'User Platform':                         'platform',
  'Цитата юзера':                          'msg',
  'Контекст діалогу':                      'insight',
  'Відповідальна команда':                 'team',
  'Статус':                                'status',
  'Ticket ID (link)':                      'url',
  'Результат \\ Коментар':                 'result',
  'Коментар від відповідальної команди':   'teamComment',
}

export async function fetchTicketsFromSheets() {
  if (!SHEETS_ID) throw new Error('VITE_SHEETS_ID не задано в .env')

  const results = await Promise.all(SHEETS_TABS.map(fetchTab))
  return results.flat()
}

async function fetchTab(tab) {
  const url = `/api/gsheets/spreadsheets/d/${SHEETS_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Google Sheets CSV ${res.status} (вкладка: ${tab})`)

  const text = await res.text()
  const [headers, ...rows] = parseCSV(text)
  if (!headers) return []

  return rows
    .filter(row => row.some(cell => cell?.trim()))
    .map(row => {
      const ticket = { _tab: tab }
      headers.forEach((h, i) => {
        const key = COL_MAP[h.trim()] ?? h.trim()
        ticket[key] = (row[i] ?? '').trim()
      })
      if (ticket.prio !== undefined) ticket.prio = Number(ticket.prio) || 0
      return ticket
    })
}

function parseCSV(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (ch === '"')                    { inQuotes = false }
      else                                    { field += ch }
    } else {
      if      (ch === '"')  { inQuotes = true }
      else if (ch === ',')  { row.push(field); field = '' }
      else if (ch === '\r') { /* skip */ }
      else if (ch === '\n') {
        row.push(field); field = ''
        if (row.some(c => c.trim())) rows.push(row)
        row = []
      } else {
        field += ch
      }
    }
  }
  if (field || row.length > 0) {
    row.push(field)
    if (row.some(c => c.trim())) rows.push(row)
  }
  return rows
}
