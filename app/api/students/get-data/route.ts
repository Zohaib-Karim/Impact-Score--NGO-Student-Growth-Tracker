import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { findAccessibleStudent, getPrincipal, studentScopeWhere } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response

    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get("studentId")
    if (studentId && !z.string().min(1).max(100).safeParse(studentId).success) {
      return NextResponse.json({ error: "Invalid student ID" }, { status: 400 })
    }
    const targetStudentId = studentId ?? auth.principal.studentId

    if (!targetStudentId) {
      return NextResponse.json({ error: "Student ID is required" }, { status: 400 })
    }
    const accessibleStudent = await findAccessibleStudent(auth.principal, targetStudentId)
    if (!accessibleStudent) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const student = await prisma.student.findUnique({
      where: { id: accessibleStudent.id },
      include: {
        user: { select: { name: true } },
        badges: { orderBy: { earnedDate: "desc" } },
        goals: { orderBy: { deadline: "asc" } },
        xpTransactions: { orderBy: { createdAt: "desc" }, take: 5 },
      },
    })
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 })
    const higherRankedStudents = await prisma.student.count({
      where: { ...studentScopeWhere(auth.principal), xp: { gt: student.xp } },
    })

    return NextResponse.json({
      success: true,
      data: {
        id: student.id,
        name: student.user.name,
        level: student.level,
        xp: student.xp,
        nextLevelXP: student.level * 1500,
        badges: student.badges,
        goals: student.goals,
        xpTransactions: student.xpTransactions,
        attendance: student.attendance,
        center: student.center,
        totalBadges: student.badges.length,
        streak: null,
        rank: higherRankedStudents + 1,
      }
    })
  } catch (error) {
    console.error("Error fetching student data:", error)
    return NextResponse.json({ error: "Failed to fetch student data" }, { status: 500 })
  }
}

