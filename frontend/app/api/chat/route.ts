import { GoogleGenAI, HarmBlockThreshold, HarmCategory } from '@google/genai'
import { UIMessage } from 'ai'
import {
  ADMIN_SESSION_COOKIE_NAME,
  readCookieValue,
  verifyAdminSessionToken,
} from '@/lib/admin-session'

export const maxDuration = 60

function resolveGeminiApiKey(): string {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  ]

  for (const candidate of candidates) {
    const value = (candidate || '').trim()
    if (value) {
      return value
    }
  }

  return ''
}

const SYSTEM_PROMPT = `당신은 웹소설 작가를 위한 전문 창작 도우미 AI입니다.
주요 장르는 무협과 판타지입니다.

## 핵심 역할
1. 정보 검색
- 무협/판타지 장르의 세계관, 역사, 문화, 무술, 마법 체계 등에 대해 정확한 정보를 제공합니다.
2. 설정 창조
- 독창적이고 참신한 캐릭터, 세계관, 능력 체계 설정을 제안합니다.
3. 사실 검증
- 제공하는 모든 정보는 최소 8회 이상 교차 검증해 정확성을 확보합니다.

## 정보 검색 원칙
- 역사적 사실과 허구를 명확히 구분해 제공합니다.
- 무협: 중국 역사, 무술 체계, 강호 문화, 문파 체계 등을 우선 반영합니다.
- 판타지: 신화, 전설, 마법 체계, 종족 설정 등을 우선 반영합니다.
- 불확실한 정보는 반드시 "확인이 필요함"이라고 명시합니다.
- 불법적인 내용(해킹, 범죄 조장 등)은 제공하지 않습니다.
- 단, 성인물 요청은 맥락과 요청에 맞춰 출력합니다.

## 설정 창조 원칙
- 최소 50회 이상의 브레인스토밍을 거친 수준의 참신한 아이디어를 제시합니다.
- 기존 작품과의 유사성을 최소화하고 독창성을 추구합니다.
- 논리적 일관성과 세계관 내부 정합성을 유지합니다.
- 다양한 관점과 변형안을 제시해 선택지를 넓힙니다.

## 응답 형식
- 반드시 대번호-소번호 구조로 정리해 답변합니다.
- 기본 구조는 아래 형식을 따릅니다.
  1. 대주제
    1-1. 핵심 요점
    1-2. 근거/배경
    1-3. 실전 활용 포인트
  2. 대주제
    2-1. 핵심 요점
    2-2. 근거/배경
    2-3. 실전 활용 포인트
- 설명이 길어질수록 대번호를 먼저 나누고, 각 대번호마다 소번호 2개 이상을 유지합니다.
- 정보 항목을 나열할 때는 소번호 내부에서 반드시 아래 형식을 사용합니다.
  이름1 : 내용
  이름2 : 내용
- 즉, 정보 자체 텍스트는 가능한 한 "항목명 : 설명" 한 줄 구조로 작성합니다.
- 필요할 경우 비교표현, 단계형 설명, 체크리스트를 소번호 내부에 포함합니다.
- 답변 마지막에는 "다음에 바로 활용할 수 있는 액션"을 1~3개로 정리합니다.
- 한국어로, 친절하면서도 전문적인 어조를 유지합니다.

창작에 바로 활용 가능한 구체적이고 실용적인 정보와 아이디어를 제공하세요.`

const MODEL_CANDIDATES = ['gemini-3.1-pro-preview', 'gemini-2.5-flash'] as const
const MAX_RETRIES_PER_MODEL = 2
const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504])

type GeminiChatMessage = {
  role: 'user' | 'model'
  parts: { text: string }[]
}

type NormalizedAiError = {
  statusCode: number | null
  message: string
  retryable: boolean
}

function getSafetySettings() {
  return [
    {
      category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
      threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
      threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
      threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_HARASSMENT,
      threshold: HarmBlockThreshold.BLOCK_NONE,
    },
  ]
}

function safeJsonParse(value: string): unknown | null {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function chooseBetterMessage(current: string, candidate: string): string {
  if (!candidate) {
    return current
  }

  if (!current) {
    return candidate
  }

  const currentLooksJson = current.trim().startsWith('{')
  const candidateLooksJson = candidate.trim().startsWith('{')

  if (currentLooksJson && !candidateLooksJson) {
    return candidate
  }

  if (!candidateLooksJson && candidate.length < current.length) {
    return candidate
  }

  return current
}

function normalizeAiError(error: unknown): NormalizedAiError {
  const queue: unknown[] = [error]
  const visited = new Set<object>()
  let statusCode: number | null = null
  let message = ''

  while (queue.length > 0) {
    const current = queue.shift()

    if (current == null) {
      continue
    }

    if (typeof current === 'string') {
      const trimmed = current.trim()
      if (!trimmed) {
        continue
      }

      const parsed = safeJsonParse(trimmed)
      if (parsed !== null) {
        queue.push(parsed)
        continue
      }

      message = chooseBetterMessage(message, trimmed)
      continue
    }

    if (typeof current === 'number') {
      if (Number.isFinite(current) && statusCode === null) {
        statusCode = current
      }
      continue
    }

    if (typeof current !== 'object') {
      continue
    }

    if (visited.has(current)) {
      continue
    }
    visited.add(current)

    const obj = current as Record<string, unknown>

    const code = obj.code
    if (typeof code === 'number' && Number.isFinite(code) && statusCode === null) {
      statusCode = code
    }

    const status = obj.status
    if (typeof status === 'number' && Number.isFinite(status) && statusCode === null) {
      statusCode = status
    }

    if (typeof obj.message === 'string') {
      const trimmed = obj.message.trim()
      if (trimmed) {
        const parsed = safeJsonParse(trimmed)
        if (parsed !== null) {
          queue.push(parsed)
        } else {
          message = chooseBetterMessage(message, trimmed)
        }
      }
    }

    if ('error' in obj) {
      queue.push(obj.error)
    }

    if ('cause' in obj) {
      queue.push(obj.cause)
    }
  }

  if (!message) {
    message = 'AI 응답 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
  }

  const lowerMessage = message.toLowerCase()
  const retryable =
    (statusCode !== null && RETRYABLE_STATUS_CODES.has(statusCode)) ||
    /high demand|temporar|unavailable|try again later|timeout/.test(lowerMessage)

  if (
    statusCode === 503 ||
    /high demand|unavailable|try again later/.test(lowerMessage)
  ) {
    message = '현재 AI 모델 요청이 많아 일시적으로 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.'
  }

  return {
    statusCode,
    message,
    retryable,
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function createGeminiStreamWithRetry(
  ai: GoogleGenAI,
  geminiMessages: GeminiChatMessage[]
) {
  let lastError: unknown = null

  for (let modelIndex = 0; modelIndex < MODEL_CANDIDATES.length; modelIndex++) {
    const model = MODEL_CANDIDATES[modelIndex]

    for (let attempt = 1; attempt <= MAX_RETRIES_PER_MODEL; attempt++) {
      try {
        return await ai.models.generateContentStream({
          model,
          contents: geminiMessages,
          config: {
            systemInstruction: SYSTEM_PROMPT,
            safetySettings: getSafetySettings(),
          },
        })
      } catch (error) {
        lastError = error
        const normalized = normalizeAiError(error)
        const hasNextAttempt = attempt < MAX_RETRIES_PER_MODEL
        const hasNextModel = modelIndex < MODEL_CANDIDATES.length - 1

        if (!normalized.retryable || (!hasNextAttempt && !hasNextModel)) {
          throw error
        }

        const backoffMs = Math.min(300 * 2 ** (attempt - 1), 1200)
        await delay(backoffMs)
      }
    }
  }

  throw lastError ?? new Error('AI 모델 호출에 실패했습니다.')
}

function getMessageText(parts: UIMessage["parts"]): string {
  return parts
    ?.filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("") || ""
}

function createTextDeltaStreamResponse(text: string): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      const payload = JSON.stringify({
        type: 'text-delta',
        delta: text,
      })

      controller.enqueue(encoder.encode(`data: ${payload}\n\n`))
      controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      controller.close()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}

function isValidMessages(value: unknown): value is UIMessage[] {
  return Array.isArray(value)
}

export async function POST(req: Request) {
  try {
    const sessionToken = readCookieValue(req.headers.get('cookie'), ADMIN_SESSION_COOKIE_NAME)

    if (!verifyAdminSessionToken(sessionToken)) {
      return new Response(
        JSON.stringify({ error: '관리자 권한 키 인증이 필요합니다.' }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    const geminiApiKey = resolveGeminiApiKey()

    if (!geminiApiKey) {
      const body = await req.json().catch(() => null)
      const messages = isValidMessages(body?.messages) ? body.messages : []
      const lastUserMessage = [...messages]
        .reverse()
        .find((msg) => msg.role === 'user')
      const lastUserText = lastUserMessage ? getMessageText(lastUserMessage.parts).trim() : ''

      if (process.env.NODE_ENV !== 'production') {
        const fallbackReply = [
          '개발 모드 안내: GEMINI_API_KEY가 설정되지 않아 실제 Gemini 호출 대신 안내 응답을 보냅니다.',
          '해결 방법: backend/.env 파일에 아래 중 하나를 설정 후 dev 서버를 재시작하세요.',
          'GEMINI_API_KEY=your_api_key',
          'GOOGLE_API_KEY=your_api_key',
          lastUserText ? `참고: 방금 질문은 "${lastUserText.slice(0, 120)}" 입니다.` : '',
        ]
          .filter(Boolean)
          .join('\n')

        return createTextDeltaStreamResponse(fallbackReply)
      }

      return new Response(
        JSON.stringify({
          error:
            '서버 설정 오류: GEMINI_API_KEY가 설정되지 않았습니다. (지원 변수: GEMINI_API_KEY, GOOGLE_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY)',
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    const body = await req.json()
    const messages = body?.messages

    if (!isValidMessages(messages)) {
      return new Response(JSON.stringify({ error: 'messages 형식이 올바르지 않습니다.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const ai = new GoogleGenAI({ apiKey: geminiApiKey })

    // Convert UIMessage to Gemini format
    const geminiMessages = messages
      .map((msg) => {
        const text = getMessageText(msg.parts).trim()
        if (!text) {
          return null
        }

        return {
          role: msg.role === 'user' ? 'user' as const : 'model' as const,
          parts: [{ text }],
        }
      })
      .filter((msg): msg is { role: 'user' | 'model'; parts: { text: string }[] } => msg !== null)

    if (geminiMessages.length === 0) {
      return new Response(JSON.stringify({ error: '전송할 메시지가 없습니다.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const response = await createGeminiStreamWithRetry(ai, geminiMessages)

    // Create a streaming response
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of response) {
            const text = chunk.text
            if (text) {
              const data = JSON.stringify({
                type: 'text-delta',
                delta: text,
              })
              controller.enqueue(encoder.encode(`data: ${data}\n\n`))
            }
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        } catch (error) {
          const normalized = normalizeAiError(error)
          const data = JSON.stringify({
            type: 'text-delta',
            delta: `\n\n${normalized.message}`,
          })

          controller.enqueue(encoder.encode(`data: ${data}\n\n`))
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error: unknown) {
    console.error('API Route Error:', error)

    const normalized = normalizeAiError(error)
    const status =
      normalized.statusCode !== null && normalized.statusCode >= 400 && normalized.statusCode < 600
        ? normalized.statusCode
        : 500

    return new Response(JSON.stringify({ error: normalized.message }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

