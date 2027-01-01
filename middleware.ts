import { jwtVerify } from "jose/jwt/verify"
import { NextRequest, NextResponse } from "next/server"

const PUBLIC_API_PATHS = new Set(["/api/auth/login", "/api/auth/register"])

function allowedRoles(path: string, method: string): string[] | null {
  if (path === "/api/demo") return ["ADMIN"]
  if (path === "/api/analytics" || path === "/api/teachers" || path === "/api/parents") {
    return ["ADMIN"]
  }
  if (method === "POST" && path === "/api/students") return ["ADMIN", "TEACHER"]
  if (
    method === "POST" &&
    [
      "/api/attendance",
      "/api/badges",
      "/api/badges/award",
      "/api/live-classes",
      "/api/schedule",
      "/api/schedules",
      "/api/students/add-badge",
      "/api/students/update-xp",
      "/api/study-materials",
      "/api/xp/award",
    ].includes(path)
  ) {
    return ["TEACHER"]
  }
  if (method === "POST" && path === "/api/students/add-goal") {
    return ["ADMIN", "TEACHER", "STUDENT"]
  }
  if (path === "/api/schedules" && method === "DELETE") return ["TEACHER"]
  if (path === "/api/goals" && method === "POST") return ["ADMIN", "TEACHER", "STUDENT"]
  if (path === "/api/goals" && method === "PUT") return ["ADMIN", "TEACHER", "STUDENT"]
  if (path.startsWith("/api/teachers/") || path.startsWith("/api/parents/")) return ["ADMIN"]
  if (path.startsWith("/api/students/") && method === "PUT") return ["ADMIN", "TEACHER"]
  return null
}

export async function middleware(request: NextRequest) {
  if (PUBLIC_API_PATHS.has(request.nextUrl.pathname)) {
    return NextResponse.next()
  }

  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    return NextResponse.json({ error: "Server authentication is not configured" }, { status: 500 })
  }

  const authorization = request.headers.get("authorization")
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { payload } = await jwtVerify(authorization.slice(7), new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
    })
    const roles = allowedRoles(request.nextUrl.pathname, request.method)
    if (roles && !roles.includes(String(payload.role))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    return NextResponse.next()
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}

export const config = {
  matcher: ["/api/:path*"],
}
