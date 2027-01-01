import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { findAccessibleStudent, getPrincipal } from "@/lib/api-auth"
import { z } from "zod"

export const dynamic = "force-dynamic"

const querySchema = z.object({
  studentId: z.string().min(1).max(100).optional(),
})

export async function GET(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response

    const { searchParams } = new URL(request.url)
    const parsedQuery = querySchema.safeParse({ studentId: searchParams.get("studentId") ?? undefined })
    if (!parsedQuery.success) {
      return NextResponse.json({ error: "Invalid student ID" }, { status: 400 })
    }
    const studentId = parsedQuery.data.studentId ?? auth.principal.studentId

    if (!studentId) {
      return NextResponse.json({ error: "Student ID is required" }, { status: 400 })
    }

    const student = await findAccessibleStudent(auth.principal, studentId)
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const studentWithDetails = await prisma.student.findUnique({
      where: { id: student.id },
      include: {
        user: { select: { name: true, email: true } },
        badges: true,
        goals: true,
        xpTransactions: true,
        attendanceRecords: true,
      },
    })

    if (!studentWithDetails) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    // Calculate statistics
    const totalXP = studentWithDetails.xp
    const level = studentWithDetails.level
    const badgeCount = studentWithDetails.badges.length
    const goalCount = studentWithDetails.goals.length
    const completedGoals = studentWithDetails.goals.filter((g) => g.status === "COMPLETED").length
    const attendanceCount = studentWithDetails.attendanceRecords.length
    const presentCount = studentWithDetails.attendanceRecords.filter((a) => a.status === "PRESENT").length
    const attendancePercentage = attendanceCount > 0 ? (presentCount / attendanceCount) * 100 : 0

    // XP breakdown by category
    const xpByCategory: Record<string, number> = {}
    studentWithDetails.xpTransactions.forEach((tx) => {
      xpByCategory[tx.category] = (xpByCategory[tx.category] || 0) + tx.amount
    })

    const analytics = {
      student: {
        id: studentWithDetails.id,
        name: studentWithDetails.user.name,
        email: studentWithDetails.user.email,
        level,
        totalXP,
      },
      badges: {
        total: badgeCount,
        list: studentWithDetails.badges,
      },
      goals: {
        total: goalCount,
        completed: completedGoals,
        pending: goalCount - completedGoals,
        list: studentWithDetails.goals,
      },
      attendance: {
        total: attendanceCount,
        present: presentCount,
        percentage: Math.round(attendancePercentage),
      },
      xp: {
        total: totalXP,
        byCategory: xpByCategory,
        transactions: studentWithDetails.xpTransactions,
      },
    }

    return NextResponse.json({ success: true, data: analytics }, { status: 200 })
  } catch (error) {
    console.error("Error fetching analytics:", error)
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 })
  }
}

