import { useState, useRef } from 'react'
import { AI_PRESETS } from '../data/tickets'

const LOAD_MSGS = ['Аналізую тікет...', 'Формулюю інсайт...', 'Генерую резюме...', 'Майже готово...']

export default function AISummary({ ticket, typeCount }) {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [msgIdx, setMsgIdx] = useState(0)
  const timer = useRef(null)

  const generate = async () => {
    setLoading(true); setMsgIdx(0)
    timer.current = setInterval(() => setMsgIdx(i => Math.min(i + 1, LOAD_MSGS.length - 1)), 900)
    const preset = AI_PRESETS[ticket.type]
    if (preset) {
      await new Promise(r => setTimeout(r, 1200))
      clearInterval(timer.current); setSummary(preset); setLoading(false); return
    }
    try {
      const res = await fetch('/api/anthropic/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': import.meta.env.VITE_ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514', max_tokens: 300,
          messages: [{ role: 'user', content: `CX-аналітик онлайн-казино. 1-2 речення бізнес-інсайту українською.\nТип: ${ticket.type} | Проект: ${ticket.proj} | Тональність: ${ticket.sent} | Команда: ${ticket.team} | Схожих: ${typeCount}\nКлієнт: "${ticket.msg}"\nІнсайт агента: "${ticket.insight}"` }],
        }),
      })
      const data = await res.json()
      clearInterval(timer.current)
      setSummary(data.content?.find(b => b.type === 'text')?.text || 'Не вдалося згенерувати.')
    } catch (e) { clearInterval(timer.current); setSummary('Помилка: ' + e.message) }
    setLoading(false)
  }

  if (summary) return (
    <div className="ai-summary">
      <span className="ai-label">AI-резюме</span>
      {summary}
    </div>
  )
  if (loading) return <div className="ai-summary ai-loading">{LOAD_MSGS[msgIdx]}</div>
  return <button className="ai-btn" onClick={generate}>Згенерувати AI-резюме ✦</button>
}
