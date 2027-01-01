import { type NextRequest, NextResponse } from "next/server"
import { POST as awardBadge } from "@/app/api/badges/route"

export async function POST(request: NextRequest) {
  try {
    return await awardBadge(request)
  } catch (error) {
    console.error("Error adding badge:", error)
    return NextResponse.json({ error: "Failed to add badge" }, { status: 500 })
  }
}

