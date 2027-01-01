import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { findAccessibleStudent, getPrincipal, requireRole, studentScopeWhere } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import { validateJson } from "@/lib/request-validation"

const awardBadgeSchema = z.object({
  studentId: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(1000).optional(),
  icon: z.string().max(32).optional(),
}).strict()

export async function GET(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response

    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get("studentId")
    if (studentId && !z.string().min(1).max(100).safeParse(studentId).success) {
      return NextResponse.json({ error: "Invalid student ID" }, { status: 400 })
    }
    const accessibleStudents = await prisma.student.findMany({
      where: studentScopeWhere(auth.principal),
      select: { id: true },
    })
    const studentIds = accessibleStudents.map(({ id }) => id)
    if (studentId) {
      const student = await findAccessibleStudent(auth.principal, studentId)
      if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const badges = await prisma.badge.findMany({
      where: { studentId: studentId ? { equals: studentId } : { in: studentIds } },
      orderBy: { earnedDate: "desc" },
    })

    return NextResponse.json({ success: true, data: badges }, { status: 200 })
  } catch (error) {
    console.error("Error fetching badges:", error)
    return NextResponse.json({ error: "Failed to fetch badges" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "TEACHER")
    if (roleError) return roleError

    const input = await validateJson(request, awardBadgeSchema)
    if (input.response) return input.response
    const { studentId, name, description, icon } = input.data
    const student = await findAccessibleStudent(auth.principal, studentId)
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const existingBadge = await prisma.badge.findFirst({ where: { studentId, name } })
    if (existingBadge) {
      return NextResponse.json({ error: "Badge already awarded" }, { status: 409 })
    }

    const badge = await prisma.badge.create({
      data: {
        studentId,
        name,
        description: description || "",
        icon: icon || "🏆",
      },
    })

    return NextResponse.json({ success: true, data: badge }, { status: 201 })
  } catch (error) {
    console.error("Error creating badge:", error)
    return NextResponse.json({ error: "Failed to create badge" }, { status: 500 })
  }
}

