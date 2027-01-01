import { NextResponse } from "next/server"
import { type NextRequest } from "next/server"
import { z } from "zod"
import { getPrincipal, requireRole } from "@/lib/api-auth"
import { validateJson } from "@/lib/request-validation"

const demoPayloadSchema = z.record(z.union([
  z.string().max(1000),
  z.number().finite(),
  z.boolean(),
  z.null(),
])).refine((data) => Object.keys(data).length <= 30, "Too many fields")

export async function GET(request: NextRequest) {
  const auth = await getPrincipal(request)
  if (auth.response) return auth.response
  const roleError = requireRole(auth.principal, "ADMIN")
  if (roleError) return roleError

  return NextResponse.json({
    message: "ImpactScore API is running",
    timestamp: new Date().toISOString(),
  })
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "ADMIN")
    if (roleError) return roleError

    const input = await validateJson(request, demoPayloadSchema)
    if (input.response) return input.response

    return NextResponse.json({
      success: true,
      data: input.data,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
}
