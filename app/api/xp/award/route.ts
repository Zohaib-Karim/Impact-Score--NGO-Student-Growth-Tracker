import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { getPrincipal, requireRole } from "@/lib/api-auth"
import { validateJson } from "@/lib/request-validation"
import { awardStudentXp } from "@/lib/xp-service"

const awardXpSchema = z.object({
  studentId: z.string().min(1).max(100),
  amount: z.number().int().min(1).max(1000),
  category: z.string().trim().min(1).max(50),
  note: z.string().trim().max(1000).optional(),
}).strict()

export async function POST(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "TEACHER")
    if (roleError) return roleError

    const input = await validateJson(request, awardXpSchema)
    if (input.response) return input.response
    const result = await awardStudentXp(auth.principal, input.data)
    if (!result) return NextResponse.json({ error: "Student not found" }, { status: 404 })

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error("Error awarding XP:", error)
    return NextResponse.json({ error: "Failed to award XP" }, { status: 500 })
  }
}
