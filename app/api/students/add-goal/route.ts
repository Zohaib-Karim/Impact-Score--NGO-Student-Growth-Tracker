import { type NextRequest, NextResponse } from "next/server"
import { POST as createGoal } from "@/app/api/goals/route"

export async function POST(request: NextRequest) {
  try {
    return await createGoal(request)
  } catch (error) {
    console.error("Error adding goal:", error)
    return NextResponse.json({ error: "Failed to add goal" }, { status: 500 })
  }
}

