import React, { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { Link, useLocation } from 'react-router-dom'

const API_BASE_URL = 'http://localhost:5000'

interface ChatbotProduct {
  _id: string
  productId: string
  name: string
  shortDescription: string
  price: number
  priceLabel: string
  category: string
  mainImage: string
  stock: number
}

interface ChatbotMessage {
  id: string
  role: 'assistant' | 'user'
  content: string
  products?: ChatbotProduct[]
  quickReplies?: string[]
  createdAt: string
}

const createAssistantMessage = (
  content: string,
  quickReplies: string[] = [],
  products: ChatbotProduct[] = []
): ChatbotMessage => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  role: 'assistant',
  content,
  quickReplies,
  products,
  createdAt: new Date().toISOString()
})

const createUserMessage = (content: string): ChatbotMessage => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  role: 'user',
  content,
  createdAt: new Date().toISOString()
})

const defaultWelcomeMessage = createAssistantMessage(
  'Hello! I\'m your BionicArm Assistant — here to help with products, pricing, shipping, warranty, and support. How can I assist you today?',
  ['Show featured products', 'What is shipping policy?', 'How can I contact support?', 'Help with login']
)

const getProductImage = (path: string) => {
  if (!path) return '/placeholder-product.svg'
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_BASE_URL}${path}`
}

// ── 3-D Bionic Arm SVG Avatar ─────────────────────────────────────────────────
const BionicAvatarSVG: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Outer glow ring */}
    <circle cx="50" cy="50" r="48" fill="url(#outerGlow)" opacity="0.18" />

    {/* Background sphere */}
    <circle cx="50" cy="50" r="44" fill="url(#sphereBg)" />

    {/* Hex grid pattern overlay */}
    <circle cx="50" cy="50" r="44" fill="url(#hexGrid)" opacity="0.12" />

    {/* Robotic arm – lower segment */}
    <rect x="38" y="62" width="24" height="22" rx="6" fill="url(#armGrad)" />
    <rect x="42" y="67" width="16" height="4" rx="2" fill="url(#jointGrad)" opacity="0.7" />
    <rect x="42" y="74" width="16" height="4" rx="2" fill="url(#jointGrad)" opacity="0.7" />

    {/* Robotic arm – upper segment */}
    <rect x="34" y="38" width="32" height="26" rx="8" fill="url(#armGrad)" />

    {/* Circuit line details on arm */}
    <line x1="42" y1="44" x2="58" y2="44" stroke="url(#circuitLine)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
    <line x1="42" y1="50" x2="58" y2="50" stroke="url(#circuitLine)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
    <line x1="42" y1="56" x2="58" y2="56" stroke="url(#circuitLine)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
    <circle cx="59" cy="44" r="2" fill="#7dd3fc" opacity="0.9" />
    <circle cx="59" cy="50" r="2" fill="#c4b5fd" opacity="0.9" />
    <circle cx="59" cy="56" r="2" fill="#7dd3fc" opacity="0.9" />

    {/* Fingers */}
    <rect x="28" y="28" width="10" height="18" rx="5" fill="url(#fingerGrad)" />
    <rect x="41" y="22" width="10" height="20" rx="5" fill="url(#fingerGrad)" />
    <rect x="55" y="24" width="10" height="18" rx="5" fill="url(#fingerGrad)" />
    <rect x="67" y="30" width="9" height="14" rx="4.5" fill="url(#fingerGrad)" />

    {/* Knuckle joints */}
    <rect x="28" y="42" width="10" height="4" rx="2" fill="url(#jointGrad)" />
    <rect x="41" y="39" width="10" height="4" rx="2" fill="url(#jointGrad)" />
    <rect x="55" y="39" width="10" height="4" rx="2" fill="url(#jointGrad)" />
    <rect x="67" y="41" width="9" height="4" rx="2" fill="url(#jointGrad)" />

    {/* Energy orb in palm */}
    <circle cx="50" cy="52" r="7" fill="url(#orbGrad)" />
    <circle cx="50" cy="52" r="4" fill="white" opacity="0.35" />

    {/* Arc spark left */}
    <path d="M30 36 Q26 30 30 24" stroke="#67e8f9" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.85" />
    {/* Arc spark right */}
    <path d="M70 36 Q74 30 70 24" stroke="#a78bfa" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.85" />

    {/* Gradients & patterns */}
    <defs>
      <radialGradient id="outerGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#7dd3fc" />
        <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
      </radialGradient>

      <radialGradient id="sphereBg" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#0f1736" />
        <stop offset="100%" stopColor="#07090f" />
      </radialGradient>

      <pattern id="hexGrid" x="0" y="0" width="14" height="12" patternUnits="userSpaceOnUse">
        <polygon points="7,1 13,4 13,10 7,13 1,10 1,4" stroke="#4f6ef7" strokeWidth="0.6" fill="none" />
      </pattern>

      <linearGradient id="armGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1e3a8a" />
        <stop offset="50%" stopColor="#1d4ed8" />
        <stop offset="100%" stopColor="#4338ca" />
      </linearGradient>

      <linearGradient id="fingerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1e40af" />
        <stop offset="100%" stopColor="#6d28d9" />
      </linearGradient>

      <linearGradient id="jointGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#67e8f9" />
        <stop offset="100%" stopColor="#a78bfa" />
      </linearGradient>

      <radialGradient id="orbGrad" cx="40%" cy="35%" r="60%">
        <stop offset="0%" stopColor="#e0f2fe" />
        <stop offset="40%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#7c3aed" />
      </radialGradient>

      <linearGradient id="circuitLine" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#818cf8" />
      </linearGradient>
    </defs>
  </svg>
)

// ── Typing dots indicator ──────────────────────────────────────────────────────
const TypingDots: React.FC = () => (
  <span className="cb-typing-dots" aria-label="Typing">
    <span /><span /><span />
  </span>
)

// ── Main Widget ────────────────────────────────────────────────────────────────
const ChatbotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [hasUnread, setHasUnread] = useState(false)
  const [messages, setMessages] = useState<ChatbotMessage[]>([defaultWelcomeMessage])
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const location = useLocation()

  const latestQuickReplies = useMemo(() => {
    const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant')
    return latestAssistant?.quickReplies || []
  }, [messages])

  useEffect(() => {
    if (!isOpen) return
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isOpen])

  useEffect(() => {
    setIsOpen(false)
  }, [location.pathname])

  const appendAssistantMessage = (message: ChatbotMessage) => {
    setMessages((prev) => [...prev, message])
    if (!isOpen) setHasUnread(true)
  }

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim()
    if (!text || isSending) return

    setMessages((prev) => [...prev, createUserMessage(text)])
    setInputValue('')
    setIsSending(true)

    try {
      const response = await axios.post(`${API_BASE_URL}/api/chatbot/message`, { message: text })
      const payload = response.data?.data

      appendAssistantMessage({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        role: 'assistant',
        content: payload?.reply || 'I can help with product and support questions.',
        products: Array.isArray(payload?.products) ? payload.products : [],
        quickReplies: Array.isArray(payload?.quickReplies) ? payload.quickReplies.slice(0, 4) : [],
        createdAt: payload?.timestamp || new Date().toISOString()
      })
    } catch (error) {
      appendAssistantMessage(
        createAssistantMessage(
          'I could not connect to the help service right now. Please try again in a moment.',
          ['Show featured products', 'How can I contact support?']
        )
      )
      console.error('Chatbot request failed:', error)
    } finally {
      setIsSending(false)
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await sendMessage(inputValue)
  }

  const toggleChat = () => {
    setIsOpen((prev) => {
      const next = !prev
      if (next) setHasUnread(false)
      return next
    })
  }

  return (
    <div className={`cb-widget ${isOpen ? 'cb-open' : ''}`}>
      {/* ── Chat Panel ── */}
      {isOpen && (
        <section className="cb-panel" aria-label="BionicArm Assistant">

          {/* Header */}
          <header className="cb-header">
            <div className="cb-header-avatar">
              <div className="cb-avatar-ring">
                <BionicAvatarSVG size={46} />
              </div>
              <span className="cb-online-dot" aria-hidden="true" />
            </div>
            <div className="cb-header-info">
              <h3>BionicArm Assistant</h3>
              <p>User help &amp; product guidance</p>
            </div>
            <button
              type="button"
              className="cb-close-btn"
              onClick={toggleChat}
              aria-label="Close chatbot"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </header>

          {/* Messages */}
          <div className="cb-messages">
            {messages.map((message) => (
              <article key={message.id} className={`cb-msg cb-msg-${message.role}`}>
                {message.role === 'assistant' && (
                  <div className="cb-msg-avatar">
                    <BionicAvatarSVG size={28} />
                  </div>
                )}
                <div className="cb-msg-bubble">
                  <p>{message.content}</p>

                  {message.products && message.products.length > 0 && (
                    <div className="cb-product-list">
                      {message.products.map((product) => (
                        <Link
                          key={`${message.id}-${product._id}`}
                          to={`/product/${product._id}`}
                          className="cb-product-card"
                          onClick={() => setIsOpen(false)}
                        >
                          <img
                            src={getProductImage(product.mainImage)}
                            alt={product.name}
                            onError={(e) => {
                              const t = e.target as HTMLImageElement
                              t.src = '/placeholder-product.svg'
                            }}
                          />
                          <div className="cb-product-info">
                            <h4>{product.name}</h4>
                            <p>{product.shortDescription}</p>
                            <span className="cb-product-price">
                              {product.priceLabel || `$${product.price.toLocaleString()}`}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}

            {isSending && (
              <article className="cb-msg cb-msg-assistant">
                <div className="cb-msg-avatar">
                  <BionicAvatarSVG size={28} />
                </div>
                <div className="cb-msg-bubble cb-msg-typing">
                  <TypingDots />
                </div>
              </article>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Replies */}
          {latestQuickReplies.length > 0 && (
            <div className="cb-quick-replies">
              {latestQuickReplies.map((reply) => (
                <button
                  key={reply}
                  type="button"
                  className="cb-quick-btn"
                  onClick={() => sendMessage(reply)}
                  disabled={isSending}
                >
                  {reply}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form className="cb-input-row" onSubmit={handleSubmit}>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask me anything…"
              maxLength={500}
              disabled={isSending}
            />
            <button type="submit" className="cb-send-btn" disabled={isSending || !inputValue.trim()} aria-label="Send message">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </section>
      )}

      {/* ── Toggle Button ── */}
      <button
        type="button"
        className="cb-toggle-btn"
        onClick={toggleChat}
        aria-label={isOpen ? 'Close chatbot' : 'Open BionicArm Assistant'}
      >
        {isOpen ? (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <span className="cb-toggle-icon-wrap">
            <BionicAvatarSVG size={38} />
          </span>
        )}
        {!isOpen && hasUnread && <span className="cb-badge" aria-label="New message">●</span>}
      </button>
    </div>
  )
}

export default ChatbotWidget
