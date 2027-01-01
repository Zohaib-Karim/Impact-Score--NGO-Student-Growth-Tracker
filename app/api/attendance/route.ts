import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { findAccessibleStudent, getPrincipal, requireRole, studentScopeWhere } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import { validateJson } from "@/lib/request-validation"

const attendanceSchema = z.object({
  studentId: z.string().min(1).max(100),
  date: z.string().min(1).max(40).refine((value) => Number.isFinite(Date.parse(value))),
  status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]),
  notes: z.string().max(1000).optional(),
}).strict()

export async function GET(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response

    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get("studentId")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    const dateSchema = z.string().min(1).max(40).refine((value) => Number.isFinite(Date.parse(value)))
    if ((startDate && !dateSchema.safeParse(startDate).success) || (endDate && !dateSchema.safeParse(endDate).success)) {
      return NextResponse.json({ error: "Invalid date filter" }, { status: 400 })
    }

    const where = { ...studentScopeWhere(auth.principal) }
    if (studentId) {
      const student = await findAccessibleStudent(auth.principal, studentId)
      if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 })
      where.id = student.id
    }
    if (startDate || endDate) {
      where.attendanceRecords = {
        some: {
          date: {
            ...(startDate ? { gte: new Date(startDate) } : {}),
            ...(endDate ? { lte: new Date(endDate) } : {}),
          },
        },
      }
    }

    const studentIds = await prisma.student.findMany({ where, select: { id: true } })
    const records = await prisma.attendance.findMany({
      where: {
        studentId: { in: studentIds.map(({ id }) => id) },
        ...(startDate || endDate
          ? {
              date: {
                ...(startDate ? { gte: new Date(startDate) } : {}),
                ...(endDate ? { lte: new Date(endDate) } : {}),
              },
            }
          : {}),
      },
      include: {
        student: { select: { user: { select: { name: true } } } },
      },
      orderBy: { date: "desc" },
    })

    return NextResponse.json({ success: true, data: records }, { status: 200 })
  } catch (error) {
    console.error("Error fetching attendance:", error)
    return NextResponse.json({ error: "Failed to fetch attendance" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "TEACHER")
    if (roleError) return roleError

    const input = await validateJson(request, attendanceSchema)
    if (input.response) return input.response
    const { studentId, date, status, notes } = input.data
    const student = await findAccessibleStudent(auth.principal, studentId)
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const attendance = await prisma.attendance.create({
      data: {
        studentId,
        date: new Date(date),
        status,
        notes: notes || undefined,
      },
    })

    return NextResponse.json({ success: true, data: attendance }, { status: 201 })
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "Attendance already exists for this date" }, { status: 409 })
    }
    console.error("Error marking attendance:", error)
    return NextResponse.json({ error: "Failed to mark attendance" }, { status: 500 })
  }
}

