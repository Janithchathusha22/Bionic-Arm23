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
  'Hello. I am BionicArm Assistant. Ask about products, pricing, shipping, warranty, account, or support.',
  ['Show featured products', 'What is shipping policy?', 'How can I contact support?', 'Help with login']
)

const getProductImage = (path: string) => {
  if (!path) return '/placeholder-product.svg'
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_BASE_URL}${path}`
}

const ChatbotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [hasUnread, setHasUnread] = useState(false)
  const [messages, setMessages] = useState<ChatbotMessage[]>([defaultWelcomeMessage])
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const location = useLocation()

  const latestQuickReplies = useMemo(() => {
    const latestAssistant = [...messages].reverse().find((message) => message.role === 'assistant')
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
    setMessages((previous) => [...previous, message])
    if (!isOpen) {
      setHasUnread(true)
    }
  }

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim()
    if (!text || isSending) return

    setMessages((previous) => [...previous, createUserMessage(text)])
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
    setIsOpen((previous) => {
      const nextState = !previous
      if (nextState) {
        setHasUnread(false)
      }
      return nextState
    })
  }

  return (
    <div className={`chatbot-widget ${isOpen ? 'open' : ''}`}>
      {isOpen && (
        <section className="chatbot-panel" aria-label="BionicArm Assistant">
          <header className="chatbot-header">
            <div>
              <h3>BionicArm Assistant</h3>
              <p>User help and product guidance</p>
            </div>
            <button type="button" className="chatbot-close" onClick={toggleChat} aria-label="Close chatbot">
              Close
            </button>
          </header>

          <div className="chatbot-messages">
            {messages.map((message) => (
              <article key={message.id} className={`chatbot-message ${message.role}`}>
                <p>{message.content}</p>

                {message.products && message.products.length > 0 && (
                  <div className="chatbot-product-list">
                    {message.products.map((product) => (
                      <Link
                        key={`${message.id}-${product._id}`}
                        to={`/product/${product._id}`}
                        className="chatbot-product-card"
                        onClick={() => setIsOpen(false)}
                      >
                        <img
                          src={getProductImage(product.mainImage)}
                          alt={product.name}
                          onError={(event) => {
                            const target = event.target as HTMLImageElement
                            target.src = '/placeholder-product.svg'
                          }}
                        />
                        <div className="chatbot-product-content">
                          <h4>{product.name}</h4>
                          <p>{product.shortDescription}</p>
                          <span>{product.priceLabel || `$${product.price.toLocaleString()}`}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </article>
            ))}

            {isSending && (
              <article className="chatbot-message assistant">
                <p>Assistant is typing...</p>
              </article>
            )}
            <div ref={bottomRef} />
          </div>

          {latestQuickReplies.length > 0 && (
            <div className="chatbot-quick-actions">
              {latestQuickReplies.map((reply) => (
                <button
                  key={reply}
                  type="button"
                  className="chatbot-quick-btn"
                  onClick={() => sendMessage(reply)}
                  disabled={isSending}
                >
                  {reply}
                </button>
              ))}
            </div>
          )}

          <form className="chatbot-input-row" onSubmit={handleSubmit}>
            <input
              type="text"
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              placeholder="Type your question..."
              maxLength={500}
              disabled={isSending}
            />
            <button type="submit" disabled={isSending || !inputValue.trim()}>
              Send
            </button>
          </form>
        </section>
      )}

      <button type="button" className="chatbot-toggle" onClick={toggleChat} aria-label="Open chatbot help">
        {isOpen ? 'Hide Help' : 'Chat Help'}
        {!isOpen && hasUnread && <span className="chatbot-badge">New</span>}
      </button>
    </div>
  )
}

export default ChatbotWidget
