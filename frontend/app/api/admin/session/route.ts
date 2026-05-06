import { NextResponse } from "next/server"
import {
  ADMIN_SESSION_COOKIE_NAME,
  readCookieValue,
  verifyAdminSessionToken,
} from "@/lib/admin-session"

export async function GET(request: Request) {
  const token = readCookieValue(request.headers.get("cookie"), ADMIN_SESSION_COOKIE_NAME)

  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }

  return NextResponse.json({ ok: true })
}
