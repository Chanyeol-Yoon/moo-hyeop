"use client"

import Link from "next/link"
import { useState, useRef, useEffect, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { AdminAuth } from "@/components/admin-auth"
import { detectArchiveCategory } from "../../lib/archive-categories"
import { 
  Search, 
  Send, 
  Trash2, 
  Bot, 
  User,
  Loader2,
  Archive,
  LogOut,
  History,
  MessageSquarePlus,
  Clock3,
  ChevronRight,
} from "lucide-react"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
}

interface ChatSession {
  id: string
  title: string
  preview: string
  messages: Message[]
  createdAt: string
  updatedAt: string
}

const CHAT_HISTORY_STORAGE_KEY = "search_engine_chat_history_v1"

function tryParseJson(text: string): unknown | null {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function extractApiErrorMessage(raw: string): string {
  const queue: unknown[] = [raw]
  const visited = new Set<object>()

  while (queue.length > 0) {
    const current = queue.shift()

    if (current == null) {
      continue
    }

    if (typeof current === "string") {
      const trimmed = current.trim()
      if (!trimmed) {
        continue
      }

      const parsed = tryParseJson(trimmed)
      if (parsed !== null) {
        queue.push(parsed)
        continue
      }

      return trimmed
    }

    if (typeof current !== "object") {
      continue
    }

    if (visited.has(current)) {
      continue
    }
    visited.add(current)

    const obj = current as Record<string, unknown>

    if ("error" in obj) {
      queue.unshift(obj.error)
    }

    if ("message" in obj) {
      queue.push(obj.message)
    }
  }

  return "요청 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
}

function sanitizeHistoryText(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/[*_`~>#-]/g, "")
    .trim()
}

function createSessionTitle(messages: Message[]): string {
  const firstUserMessage =
    messages.find((message) => message.role === "user")?.content || messages[0]?.content || ""

  const firstLine = firstUserMessage
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean)

  const sanitized = sanitizeHistoryText(firstLine || "")
  if (!sanitized) {
    return "새 검색 대화"
  }

  return sanitized.length > 34 ? `${sanitized.slice(0, 34)}...` : sanitized
}

function createSessionPreview(messages: Message[]): string {
  if (messages.length === 0) {
    return ""
  }

  const latestAssistant = [...messages].reverse().find((message) => message.role === "assistant")
  const source = latestAssistant?.content || messages[messages.length - 1].content
  const sanitized = sanitizeHistoryText(source)

  if (!sanitized) {
    return "미리보기가 없습니다."
  }

  return sanitized.length > 72 ? `${sanitized.slice(0, 72)}...` : sanitized
}

function sortChatSessions(sessions: ChatSession[]): ChatSession[] {
  return [...sessions].sort((a, b) => {
    const aTime = new Date(a.updatedAt).getTime()
    const bTime = new Date(b.updatedAt).getTime()
    return bTime - aTime
  })
}

function normalizeStoredMessages(value: unknown): Message[] {
  if (!Array.isArray(value)) {
    return []
  }

  const normalized: Message[] = []

  for (const item of value) {
    if (!item || typeof item !== "object") {
      continue
    }

    const candidate = item as Record<string, unknown>
    const role = candidate.role
    const content = typeof candidate.content === "string" ? candidate.content : ""

    if ((role !== "user" && role !== "assistant") || !content.trim()) {
      continue
    }

    const id =
      typeof candidate.id === "string" && candidate.id.trim()
        ? candidate.id
        : `${Date.now()}-${normalized.length}`

    normalized.push({
      id,
      role,
      content,
    })
  }

  return normalized
}

function parseStoredChatHistory(raw: string | null): ChatSession[] {
  if (!raw) {
    return []
  }

  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }

    const sessions: ChatSession[] = []

    for (let index = 0; index < parsed.length; index += 1) {
      const item = parsed[index]
      if (!item || typeof item !== "object") {
        continue
      }

      const candidate = item as Record<string, unknown>
      const messages = normalizeStoredMessages(candidate.messages)

      if (messages.length === 0) {
        continue
      }

      const id =
        typeof candidate.id === "string" && candidate.id.trim()
          ? candidate.id
          : `${Date.now()}-${index}`

      const createdAt =
        typeof candidate.createdAt === "string" && candidate.createdAt.trim()
          ? candidate.createdAt
          : new Date().toISOString()

      const updatedAt =
        typeof candidate.updatedAt === "string" && candidate.updatedAt.trim()
          ? candidate.updatedAt
          : createdAt

      const titleInput = typeof candidate.title === "string" ? candidate.title : ""
      const previewInput = typeof candidate.preview === "string" ? candidate.preview : ""

      sessions.push({
        id,
        messages,
        createdAt,
        updatedAt,
        title: titleInput.trim() || createSessionTitle(messages),
        preview: previewInput.trim() || createSessionPreview(messages),
      })
    }

    return sortChatSessions(sessions)
  } catch {
    return []
  }
}

function formatHistoryDate(input: string): string {
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) {
    return "-"
  }

  return date.toLocaleString("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function SearchEnginePage() {
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [streamingContent, setStreamingContent] = useState("")
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [showAuth, setShowAuth] = useState(false)
  const [chatHistory, setChatHistory] = useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [isHistoryPanelOpen, setIsHistoryPanelOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const chatHistoryRef = useRef<ChatSession[]>([])
  const activeSessionIdRef = useRef<string | null>(null)

  useEffect(() => {
    chatHistoryRef.current = chatHistory
  }, [chatHistory])

  useEffect(() => {
    activeSessionIdRef.current = activeSessionId
  }, [activeSessionId])

  useEffect(() => {
    const parsedHistory = parseStoredChatHistory(localStorage.getItem(CHAT_HISTORY_STORAGE_KEY))
    setChatHistory(parsedHistory)
    chatHistoryRef.current = parsedHistory
  }, [])

  const persistChatHistory = useCallback((sessions: ChatSession[]) => {
    const sorted = sortChatSessions(sessions)
    setChatHistory(sorted)
    chatHistoryRef.current = sorted
    localStorage.setItem(CHAT_HISTORY_STORAGE_KEY, JSON.stringify(sorted))
  }, [])

  const saveConversationToHistory = useCallback(
    (nextMessages: Message[]) => {
      if (nextMessages.length === 0) {
        return
      }

      const now = new Date().toISOString()
      const currentSessions = chatHistoryRef.current
      const currentSessionId = activeSessionIdRef.current
      const title = createSessionTitle(nextMessages)
      const preview = createSessionPreview(nextMessages)

      if (currentSessionId) {
        const sessionIndex = currentSessions.findIndex((session) => session.id === currentSessionId)

        if (sessionIndex >= 0) {
          const nextSessions = [...currentSessions]
          nextSessions[sessionIndex] = {
            ...nextSessions[sessionIndex],
            messages: nextMessages,
            title,
            preview,
            updatedAt: now,
          }
          persistChatHistory(nextSessions)
          return
        }
      }

      const newSessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const newSession: ChatSession = {
        id: newSessionId,
        title,
        preview,
        messages: nextMessages,
        createdAt: now,
        updatedAt: now,
      }

      activeSessionIdRef.current = newSessionId
      setActiveSessionId(newSessionId)
      persistChatHistory([newSession, ...currentSessions])
    },
    [persistChatHistory]
  )

  useEffect(() => {
    let isCancelled = false

    const checkAdminSession = async () => {
      try {
        const response = await fetch("/api/admin/session", {
          method: "GET",
          cache: "no-store",
        })

        if (isCancelled) {
          return
        }

        if (response.ok) {
          setIsAuthorized(true)
          setShowAuth(false)
        } else {
          setIsAuthorized(false)
          setShowAuth(true)
        }
      } catch {
        if (!isCancelled) {
          setIsAuthorized(false)
          setShowAuth(true)
        }
      } finally {
        if (!isCancelled) {
          setIsCheckingAuth(false)
        }
      }
    }

    checkAdminSession()

    return () => {
      isCancelled = true
    }
  }, [])

  const handleAuthenticated = useCallback(() => {
    setIsAuthorized(true)
    setShowAuth(false)
  }, [])

  const handleLogout = useCallback(async () => {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
      })
    } catch (error) {
      console.error("Logout error:", error)
    } finally {
      setIsAuthorized(false)
      setShowAuth(true)
      setMessages([])
      setStreamingContent("")
      setInput("")
      setActiveSessionId(null)
      activeSessionIdRef.current = null
    }
  }, [])

  const createArchiveTitle = useCallback((content: string) => {
    const firstLine = content
      .split("\n")
      .map((line) => line.trim())
      .find(Boolean) || "검색 결과 정리"

    const sanitized = firstLine
      .replace(/^#+\s*/, "")
      .replace(/[*_`~>-]/g, "")
      .trim()

    if (!sanitized) {
      return `검색 정리 ${new Date().toLocaleDateString("ko-KR")}`
    }

    return sanitized.length > 40 ? `${sanitized.slice(0, 40)}...` : sanitized
  }, [])

  const saveToArchive = useCallback(async (content: string) => {
    try {
      const rawContent = content
      const rawTitle = createArchiveTitle(content)
      const category = detectArchiveCategory(`${rawTitle}\n${rawContent}`)

      const response = await fetch("/api/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: rawTitle,
          content: rawContent,
          category,
        }),
      })

      if (response.status === 401) {
        setIsAuthorized(false)
        setShowAuth(true)
        throw new Error("관리자 인증이 만료되었습니다.")
      }

      if (!response.ok) {
        throw new Error("아카이브 저장 실패")
      }

      alert(`검색 정리함에 저장되었습니다. (카테고리: ${category})`)
    } catch (error) {
      console.error("Archive save error:", error)
      alert("저장 중 오류가 발생했습니다. 다시 시도해주세요.")
    }
  }, [createArchiveTitle])

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, streamingContent, scrollToBottom])

  const handleStartNewConversation = useCallback(() => {
    if (isLoading) {
      return
    }

    setMessages([])
    setStreamingContent("")
    setInput("")
    setActiveSessionId(null)
    activeSessionIdRef.current = null
    setIsHistoryPanelOpen(false)
  }, [isLoading])

  const handleSelectHistorySession = useCallback((sessionId: string) => {
    if (isLoading) {
      return
    }

    const targetSession = chatHistoryRef.current.find((session) => session.id === sessionId)
    if (!targetSession) {
      return
    }

    setMessages(targetSession.messages)
    setStreamingContent("")
    setActiveSessionId(targetSession.id)
    activeSessionIdRef.current = targetSession.id
    setIsHistoryPanelOpen(false)
  }, [isLoading])

  const handleDeleteHistorySession = useCallback(
    (sessionId: string) => {
      if (isLoading) {
        return
      }

      if (!confirm("이 히스토리를 삭제하시겠습니까?")) {
        return
      }

      const nextSessions = chatHistoryRef.current.filter((session) => session.id !== sessionId)
      persistChatHistory(nextSessions)

      if (activeSessionIdRef.current === sessionId) {
        setMessages([])
        setStreamingContent("")
        setActiveSessionId(null)
        activeSessionIdRef.current = null
      }
    },
    [isLoading, persistChatHistory]
  )

  const activeSession = useMemo(
    () => chatHistory.find((session) => session.id === activeSessionId) || null,
    [activeSessionId, chatHistory]
  )

  const sendMessage = useCallback(async (text: string) => {
    const trimmedInput = text.trim()
    if (!trimmedInput || isLoading) {
      return
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: trimmedInput,
    }

    const outgoingMessages = [...messages, userMessage]

    setMessages(outgoingMessages)
    saveConversationToHistory(outgoingMessages)
    setIsLoading(true)
    setStreamingContent("")

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: outgoingMessages.map((m) => ({
            id: m.id,
            role: m.role,
            parts: [{ type: "text", text: m.content }],
          })),
        }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          setIsAuthorized(false)
          setShowAuth(true)
          throw new Error("관리자 권한 키 인증이 필요합니다.")
        }

        const errorText = await response.text()
        const parsedErrorMessage = extractApiErrorMessage(errorText)
        throw new Error(parsedErrorMessage || response.statusText)
      }

      const reader = response.body?.getReader()
      if (!reader) throw new Error("No reader")

      const decoder = new TextDecoder()
      let fullContent = ""
      let buffer = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        buffer = lines.pop() || ""

        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith("data:")) {
            const data = trimmed.slice(5).trim()
            if (data === "[DONE]") continue
            try {
              const parsed = JSON.parse(data)
              if (parsed.type === "text-delta" && parsed.delta) {
                fullContent += parsed.delta
                setStreamingContent(fullContent)
              }
            } catch (e) {
              console.warn("JSON parse error on partial stream chunk skipped:", data)
            }
          }
        }
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: fullContent,
      }

      setMessages((prev) => {
        const nextMessages = [...prev, assistantMessage]
        saveConversationToHistory(nextMessages)
        return nextMessages
      })
      setStreamingContent("")
    } catch (error) {
      console.error("Error:", error)
      const fallbackMessage =
        error instanceof Error && error.message.trim()
          ? error.message
          : "죄송합니다. 오류가 발생했습니다. 다시 시도해주세요."

      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: fallbackMessage,
      }

      setMessages((prev) => {
        const nextMessages = [...prev, errorMessage]
        saveConversationToHistory(nextMessages)
        return nextMessages
      })
    } finally {
      setIsLoading(false)
    }
  }, [isLoading, messages, saveConversationToHistory])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return
    sendMessage(input)
    setInput("")
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const handleClearChat = () => {
    if (confirm("현재 대화를 비우고 새 대화를 시작하시겠습니까?")) {
      handleStartNewConversation()
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">관리자 권한 확인 중...</p>
        </div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-md border border-border rounded-sm bg-card p-6 text-center">
          <h1 className="text-lg font-semibold text-foreground">검색엔진 접근 제한</h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            이 페이지는 관리자 권한 키 인증 후에만 사용할 수 있습니다.
          </p>
          <Button className="mt-5" onClick={() => setShowAuth(true)}>
            관리자 권한 키 입력
          </Button>
        </div>

        {showAuth && (
          <AdminAuth
            onAuthenticated={handleAuthenticated}
            onCancel={() => setShowAuth(false)}
          />
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card p-4 md:p-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between pt-8 md:pt-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-secondary rounded-sm">
              <Search className="h-5 w-5 text-foreground" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-foreground">
                정보검색엔진
              </h1>
              <p className="text-sm text-muted-foreground">
                AI 기반 창작 도우미
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsHistoryPanelOpen((prev) => !prev)}
              className="gap-2 md:hidden"
            >
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">히스토리</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleStartNewConversation}
              disabled={isLoading}
              className="gap-2"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span className="hidden sm:inline">새 대화</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="gap-2"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">로그아웃</span>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href="/search-archive">
                <Archive className="h-4 w-4" />
                <span className="hidden sm:inline">검색 정리함</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearChat}
              disabled={messages.length === 0 && !streamingContent}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" />
              <span className="hidden sm:inline">현재 대화 비우기</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0">
        <div className="max-w-6xl mx-auto h-full p-4 md:p-6">
          <div className="grid h-full gap-4 md:grid-cols-[320px_minmax(0,1fr)]">
            <aside className={`${isHistoryPanelOpen ? "block" : "hidden"} md:block min-h-[260px] md:min-h-0`}>
              <div className="h-full rounded-sm border border-border bg-card p-3 flex flex-col">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <History className="h-4 w-4" />
                    대화 히스토리
                  </div>
                  <span className="text-xs text-muted-foreground">{chatHistory.length}개</span>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleStartNewConversation}
                  disabled={isLoading}
                  className="mb-3 gap-2"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  새 대화 시작
                </Button>

                {chatHistory.length === 0 ? (
                  <div className="flex-1 rounded-sm border border-dashed border-border bg-background/50 p-4 text-xs text-muted-foreground leading-6">
                    첫 질문을 보내면 히스토리에 자동으로 저장됩니다.
                  </div>
                ) : (
                  <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                    {chatHistory.map((session) => {
                      const isActive = activeSessionId === session.id

                      return (
                        <div
                          key={session.id}
                          className={`rounded-sm border p-2 transition-colors ${
                            isActive
                              ? "border-primary/60 bg-primary/5"
                              : "border-border bg-background/60 hover:bg-secondary/40"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectHistorySession(session.id)}
                            disabled={isLoading}
                            className="w-full text-left disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-medium text-foreground line-clamp-2">
                                {session.title}
                              </p>
                              {isActive ? (
                                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                              ) : null}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground line-clamp-2 leading-5">
                              {session.preview}
                            </p>
                          </button>

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                              <Clock3 className="h-3 w-3" />
                              {formatHistoryDate(session.updatedAt)}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-muted-foreground">
                                {session.messages.length}개 메시지
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteHistorySession(session.id)}
                                disabled={isLoading}
                                className="h-6 px-2 text-[11px] text-muted-foreground hover:text-destructive"
                              >
                                삭제
                              </Button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </aside>

            <section className="min-h-0 rounded-sm border border-border bg-card flex flex-col">
              <div className="border-b border-border px-4 py-3">
                <p className="text-xs text-muted-foreground">현재 대화</p>
                <p className="text-sm font-medium text-foreground">
                  {activeSession ? activeSession.title : "새 대화"}
                </p>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="p-4 md:p-6 space-y-6">
                  {messages.length === 0 ? (
                    <div className="text-center py-14">
                      <div className="inline-flex p-4 bg-secondary rounded-sm mb-4">
                        <Bot className="h-8 w-8 text-foreground" />
                      </div>
                      <h2 className="text-lg font-semibold text-foreground mb-2">
                        무엇을 도와드릴까요?
                      </h2>
                      <p className="text-muted-foreground max-w-md mx-auto leading-relaxed">
                        무협, 판타지 장르의 정보 검색과 설정 창조를 도와드립니다.
                        자유롭게 질문해주세요.
                      </p>
                      <div className="mt-8 grid gap-3 max-w-lg mx-auto">
                        {[
                          "무협 소설에서 사용되는 검법의 종류를 알려줘",
                          "판타지 세계관에서 마법 체계를 만들어줘",
                          "독창적인 무림 문파 설정을 제안해줘",
                        ].map((suggestion, i) => (
                          <button
                            key={i}
                            onClick={() => sendMessage(suggestion)}
                            className="text-left p-3 border border-border rounded-sm hover:bg-secondary transition-colors text-sm text-foreground"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex gap-4 ${
                          message.role === "user" ? "flex-row-reverse" : ""
                        }`}
                      >
                        <div
                          className={`flex-shrink-0 p-2 rounded-sm h-fit ${
                            message.role === "user" ? "bg-primary" : "bg-secondary"
                          }`}
                        >
                          {message.role === "user" ? (
                            <User className="h-4 w-4 text-primary-foreground" />
                          ) : (
                            <Bot className="h-4 w-4 text-foreground" />
                          )}
                        </div>
                        <div
                          className={`flex-1 max-w-[80%] ${
                            message.role === "user" ? "text-right" : ""
                          }`}
                        >
                          <div
                            className={`inline-block p-4 rounded-sm ${
                              message.role === "user"
                                ? "bg-primary text-primary-foreground"
                                : "bg-card border border-border text-foreground"
                            }`}
                          >
                            <div className="whitespace-pre-wrap leading-relaxed text-sm">
                              {message.content}
                            </div>
                          </div>
                          {message.role === "assistant" && message.content.trim() && (
                            <div className="mt-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => saveToArchive(message.content)}
                                className="h-8 px-2 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                              >
                                <Archive className="h-3.5 w-3.5" />
                                정리함에 저장
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}

                  {isLoading && (
                    <div className="flex gap-4">
                      <div className="flex-shrink-0 p-2 bg-secondary rounded-sm h-fit">
                        <Bot className="h-4 w-4 text-foreground" />
                      </div>
                      {streamingContent ? (
                        <div className="flex-1 max-w-[80%]">
                          <div className="inline-block p-4 rounded-sm bg-card border border-border text-foreground">
                            <div className="whitespace-pre-wrap leading-relaxed text-sm">
                              {streamingContent}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span className="text-sm">생각 중...</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Input Area */}
      <div className="border-t border-border bg-card p-4">
        <form onSubmit={handleSubmit} className="max-w-6xl mx-auto">
          <div className="flex gap-3">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="질문을 입력하세요... (Shift+Enter로 줄바꿈)"
              className="flex-1 min-h-[50px] max-h-[200px] resize-none"
              disabled={isLoading}
            />
            <Button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="self-end"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Gemini 3.1 Pro Preview 기반 | 무협 & 판타지 창작 전문
          </p>
        </form>
      </div>
    </div>
  )
}
