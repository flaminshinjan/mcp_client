'use client'

import { useState, useRef, useEffect } from 'react'

interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: Array<{
    id: string
    content: string
    score: number
  }>
  grounding?: {
    query: string
    results: Array<{
      title: string
      snippet: string
      url: string
    }>
  }
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null)
  const [stats, setStats] = useState<any>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    setLoading(true)
    setUploadStatus(null)

    try {
      const response = await fetch('/api/ingest', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (response.ok) {
        setUploadStatus({ type: 'success', message: data.message })
        fetchStats()
      } else {
        setUploadStatus({ type: 'error', message: data.error || 'Upload failed' })
      }
    } catch (error) {
      setUploadStatus({ type: 'error', message: 'Upload failed. Please try again.' })
    } finally {
      setLoading(false)
      event.target.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage = input.trim()
    setInput('')
    setLoading(true)

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: userMessage }),
      })

      const data = await response.json()

      if (response.ok) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.message,
          sources: data.sources,
          grounding: data.grounding,
        }])
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `Error: ${data.error || 'Failed to get response'}`,
        }])
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Failed to connect to server. Please try again.',
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ height: '100vh' }}>
      <div className="chat-container">
        <div className="upload-section" style={{ position: 'fixed', top: 16, right: 16, zIndex: 1000 }}>
          <label className="upload-button">
            <input
              type="file"
              accept=".csv"
              onChange={handleUpload}
              disabled={loading}
              style={{ display: 'none' }}
            />
            UPLOAD CSV
          </label>
          {uploadStatus && (
            <div className={`upload-status ${uploadStatus.type}`}>
              {uploadStatus.message}
            </div>
          )}
        </div>

        <div className="messages-container">
          {messages.length === 0 ? (
            <div className="empty-state">
              <h2>Welcome!</h2>
              <p>Upload a CSV file to get started, then ask questions about your data.</p>
            </div>
          ) : (
            messages.map((message, index) => (
              <div key={index} className={`message ${message.role}`}>
                <div className="message-header">
                  {message.role === 'user' ? 'You' : 'Assistant'}
                </div>
                <div className="message-bubble">
                  <div dangerouslySetInnerHTML={{ 
                    __html: message.content.replace(/\n/g, '<br />')
                      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
                  }} />
                </div>
              </div>
            ))
          )}
          {loading && messages.length > 0 && (
            <div className="message assistant">
              <div className="message-header">Assistant</div>
              <div className="message-bubble">
                <span className="loading" style={{ marginRight: '8px' }}></span>
                Thinking...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSubmit} className="input-container">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your CSV data..."
            disabled={loading}
          />
          <button type="submit" disabled={loading} className="send-button">
            Send
          </button>
        </form>

      </div>
    </div>
  )
}

