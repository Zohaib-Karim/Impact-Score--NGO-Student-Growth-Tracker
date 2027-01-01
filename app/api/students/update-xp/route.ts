import { NextRequest, NextResponse } from "next/server"
import { POST as awardXP } from "@/app/api/xp/award/route"
import { z } from "zod"
import { validateJson } from "@/lib/request-validation"

const legacyXpSchema = z.object({
  studentId: z.string().min(1).max(100),
  xp: z.number().int().min(1).max(1000),
  category: z.string().trim().min(1).max(50).default("general"),
  note: z.string().trim().max(1000).optional(),
}).strict()

export async function POST(request: NextRequest) {
  try {
    const input = await validateJson(request, legacyXpSchema)
    if (input.response) return input.response
    const normalizedRequest = new NextRequest(request.url, {
      method: "POST",
      headers: request.headers,
      body: JSON.stringify({
        studentId: input.data.studentId,
        amount: input.data.xp,
        category: input.data.category,
        note: input.data.note,
      }),
    })
    return awardXP(normalizedRequest)
  } catch (error) {
    console.error("Error updating XP:", error)
    return NextResponse.json({ error: "Failed to update XP" }, { status: 500 })
  }
}

