import { type NextRequest, NextResponse } from "next/server"
import { getPrincipal, requireRole } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "ADMIN")
    if (roleError) return roleError

    const students = await prisma.student.findMany({
      where: { center: auth.principal.center },
      include: {
        user: { select: { name: true } },
        badges: { select: { id: true } },
      },
      orderBy: { xp: "desc" },
    })
    const currentMonthStart = new Date()
    currentMonthStart.setDate(1)
    currentMonthStart.setHours(0, 0, 0, 0)
    const previousMonthStart = new Date(currentMonthStart)
    previousMonthStart.setMonth(previousMonthStart.getMonth() - 1)
    const currentMonthStudents = students.filter((student) => student.createdAt >= currentMonthStart).length
    const previousMonthStudents = students.filter(
      (student) => student.createdAt >= previousMonthStart && student.createdAt < currentMonthStart,
    ).length

    const analytics = {
      totalStudents: students.length,
      totalXP: students.reduce((sum, s) => sum + s.xp, 0),
      averageAttendance: Math.round(students.reduce((sum, s) => sum + s.attendance, 0) / (students.length || 1)),
      badgesAwarded: students.reduce((sum, s) => sum + s.badges.length, 0),
      monthlyGrowth: previousMonthStudents === 0
        ? currentMonthStudents > 0 ? 100 : 0
        : Math.round(((currentMonthStudents - previousMonthStudents) / previousMonthStudents) * 100),
      topStudents: students.slice(0, 5).map((student) => ({
        id: student.id,
        name: student.user.name,
        xp: student.xp,
        level: student.level,
        center: student.center,
        badges: student.badges.length,
      })),
    }

    return NextResponse.json({ success: true, data: analytics }, { status: 200 })
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 })
  }
}
