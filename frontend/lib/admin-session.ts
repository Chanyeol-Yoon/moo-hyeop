import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"

export const ADMIN_SESSION_COOKIE_NAME = "admin_session"

const SESSION_TTL_SECONDS = 12 * 60 * 60
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000

function getSessionSecret() {
  const secret =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD_HASH ||
    "dev-admin-session-secret"

  return secret.trim() || "dev-admin-session-secret"
}

function createSignature(payload: string) {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url")
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)

  if (left.length !== right.length) {
    return false
  }

  return timingSafeEqual(left, right)
}

export function createAdminSessionToken(now = Date.now()) {
  const expiresAt = now + SESSION_TTL_MS
  const payload = `v1:${expiresAt}`
  const signature = createSignature(payload)

  return {
    token: `${payload}.${signature}`,
    maxAge: SESSION_TTL_SECONDS,
  }
}

export function verifyAdminSessionToken(token?: string | null, now = Date.now()) {
  if (!token) {
    return false
  }

  const separator = token.lastIndexOf(".")
  if (separator <= 0 || separator >= token.length - 1) {
    return false
  }

  const payload = token.slice(0, separator)
  const signature = token.slice(separator + 1)

  if (!payload.startsWith("v1:")) {
    return false
  }

  const expiresAt = Number(payload.slice(3))
  if (!Number.isFinite(expiresAt) || expiresAt <= now) {
    return false
  }

  const expectedSignature = createSignature(payload)
  return safeEqual(signature, expectedSignature)
}

export function readCookieValue(cookieHeader: string | null, name: string) {
  if (!cookieHeader) {
    return null
  }

  const pairs = cookieHeader.split(";")

  for (const pair of pairs) {
    const trimmed = pair.trim()
    if (!trimmed) {
      continue
    }

    const equalsIndex = trimmed.indexOf("=")
    if (equalsIndex <= 0) {
      continue
    }

    const key = trimmed.slice(0, equalsIndex)
    if (key !== name) {
      continue
    }

    const rawValue = trimmed.slice(equalsIndex + 1)

    try {
      return decodeURIComponent(rawValue)
    } catch {
      return rawValue
    }
  }

  return null
}