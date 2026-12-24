import { useEffect, useRef, useState } from 'react'
import { ArrowUp, MessageCircle, Sparkles, X } from 'lucide-react'
import { localClinicReply } from '../chatAssistant.js'
import { getUiText } from '../translations.js'

function makeWelcomeMessage(language) {
  return { id: 'welcome', role: 'assistant', content: getUiText(language).chat.welcome }
}

export default function ClinicChatWidget({ language = 'en' }) {
  const text = getUiText(language).chat
  const [isOpen, setIsOpen] = useState(false)
  const [mode, setMode] = useState('local')
  const [messages, setMessages] = useState(() => [makeWelcomeMessage(language)])
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const panelRef = useRef(null)
  const inputRef = useRef(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    fetch('/api/chat/status')
      .then((response) => response.ok ? response.json() : null)
      .then((status) => { if (status) setMode(status.mode) })
      .catch(() => setMode('local'))
  }, [])

  useEffect(() => {
    if (!isOpen) return undefined
    inputRef.current?.focus()
    function closeOnEscape(event) {
      if (event.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isOpen])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isSending])

  useEffect(() => {
    setMessages([makeWelcomeMessage(language)])
    setDraft('')
  }, [language])

  async function sendMessage(value) {
    const text = value.trim()
    if (!text || isSending) return

    const userMessage = { id: `${Date.now()}-user`, role: 'user', content: text }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setDraft('')
    setIsSending(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          messages: nextMessages.filter((message) => message.id !== 'welcome').slice(-8).map(({ role, content }) => ({ role, content })),
        }),
      })
      if (!response.ok) throw new Error('Chat service unavailable')
      const result = await response.json()
      setMode(result.mode || 'local')
      setMessages((current) => [...current, { id: `${Date.now()}-assistant`, role: 'assistant', content: result.reply }])
    } catch {
      setMode('local')
      setMessages((current) => [...current, { id: `${Date.now()}-assistant`, role: 'assistant', content: localClinicReply(text, language) }])
    } finally {
      setIsSending(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendMessage(draft)
  }

  return (
    <div className="clinic-chat-widget">
      {isOpen && (
        <section className="chat-panel" id="clinic-chat-panel" role="dialog" aria-label={text.title} aria-modal="false" ref={panelRef}>
          <header className="chat-header">
            <span className="chat-avatar" aria-hidden="true"><Sparkles size={17} /></span>
            <div className="chat-header-copy">
              <strong>{text.title}</strong>
              <span>{mode === 'ai' ? text.ai : text.local}</span>
            </div>
            <button className="chat-close" type="button" aria-label="Close chat" onClick={() => setIsOpen(false)}><X size={19} /></button>
          </header>

          <div className="chat-messages" role="log" aria-live="polite" aria-relevant="additions text">
            {messages.map((message) => (
              <div className={`chat-message ${message.role}`} key={message.id}>
                <span className="chat-message-label">{message.role === 'assistant' ? text.assistant : text.you}</span>
                <p>{message.content}</p>
              </div>
            ))}
            {isSending && <div className="chat-typing" role="status">{text.thinking}</div>}
            {messages.length === 1 && (
              <div className="chat-suggestions" aria-label={text.suggestionsLabel}>
                {text.suggestions.map((question) => <button key={question} type="button" onClick={() => sendMessage(question)}>{question}</button>)}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="chat-notice">
            {mode === 'ai' ? text.aiNotice : text.localNotice}
          </div>
          <form className="chat-composer" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="clinic-chat-input">{text.inputLabel}</label>
            <input id="clinic-chat-input" ref={inputRef} value={draft} maxLength={700} onChange={(event) => setDraft(event.target.value)} placeholder={text.placeholder} autoComplete="off" />
            <button type="submit" disabled={!draft.trim() || isSending} aria-label={text.send}><ArrowUp size={18} /></button>
          </form>
        </section>
      )}
      <button className={isOpen ? 'chat-launcher is-open' : 'chat-launcher'} type="button" aria-label={isOpen ? text.close : text.open} aria-expanded={isOpen} aria-controls="clinic-chat-panel" onClick={() => setIsOpen((open) => !open)}>
        {isOpen ? <X size={21} /> : <MessageCircle size={21} />}
      </button>
    </div>
  )
}
