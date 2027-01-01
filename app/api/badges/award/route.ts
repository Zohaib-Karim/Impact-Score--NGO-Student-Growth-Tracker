import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { POST as awardBadge } from "@/app/api/badges/route"
import { validateJson } from "@/lib/request-validation"

const legacyBadgeSchema = z.object({
  studentId: z.string().min(1).max(100),
  badgeName: z.string().trim().min(1).max(100),
  description: z.string().trim().max(1000).optional(),
  icon: z.string().max(32).optional(),
}).strict()

export async function POST(request: NextRequest) {
  try {
    const input = await validateJson(request, legacyBadgeSchema)
    if (input.response) return input.response
    const normalizedRequest = new NextRequest(request.url, {
      method: "POST",
      headers: request.headers,
      body: JSON.stringify({
        studentId: input.data.studentId,
        name: input.data.badgeName,
        description: input.data.description,
        icon: input.data.icon,
      }),
    })
    return await awardBadge(normalizedRequest)
  } catch (error) {
    console.error("Error awarding badge:", error)
    return NextResponse.json({ error: "Failed to award badge" }, { status: 500 })
  }
}
