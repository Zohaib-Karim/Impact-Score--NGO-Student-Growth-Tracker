import { type NextRequest, NextResponse } from "next/server"
import { type Prisma } from "@prisma/client"
import { z } from "zod"
import { findAccessibleStudent, getPrincipal, requireRole, studentScopeWhere } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import { validateJson } from "@/lib/request-validation"

const createLiveClassSchema = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).optional(),
  googleMeetLink: z.string().url().max(2048).refine((value) => new URL(value).protocol === "https:"),
  scheduledTime: z.string().min(1).max(40).refine((value) => Number.isFinite(Date.parse(value))),
  center: z.string().trim().max(100).optional(),
  studentIds: z.array(z.string().min(1).max(100)).max(100).default([])
    .refine((studentIds) => new Set(studentIds).size === studentIds.length, "Student IDs must be unique"),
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
    let where: Prisma.LiveClassWhereInput
    if (auth.principal.role === "ADMIN") {
      where = { center: auth.principal.center }
    } else if (auth.principal.role === "TEACHER") {
      where = { teacherId: auth.principal.teacherId ?? "" }
    } else {
      const students = await prisma.student.findMany({
        where: studentScopeWhere(auth.principal),
        select: { id: true },
      })
      where = { liveClassStudents: { some: { studentId: { in: students.map(({ id }) => id) } } } }
    }

    if (studentId) {
      const student = await findAccessibleStudent(auth.principal, studentId)
      if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 })
      where = { ...where, liveClassStudents: { some: { studentId: student.id } } }
    }

    const classes = await prisma.liveClass.findMany({
      where,
      include: {
        teacher: { select: { user: { select: { name: true } } } },
        liveClassStudents: { select: { studentId: true } },
      },
      orderBy: { scheduledTime: "asc" },
    })
    return NextResponse.json({ success: true, data: classes }, { status: 200 })
  } catch (error) {
    console.error("Error fetching live classes:", error)
    return NextResponse.json({ error: "Failed to fetch live classes" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "TEACHER")
    if (roleError) return roleError
    if (!auth.principal.teacherId) {
      return NextResponse.json({ error: "Teacher profile not found" }, { status: 403 })
    }

    const input = await validateJson(request, createLiveClassSchema)
    if (input.response) return input.response
    const { title, description, googleMeetLink, scheduledTime, studentIds } = input.data
    const students = await prisma.student.findMany({
      where: {
        id: { in: studentIds },
        teacherId: auth.principal.teacherId,
        center: auth.principal.center,
      },
      select: { id: true },
    })
    if (students.length !== studentIds.length) {
      return NextResponse.json({ error: "One or more students are unavailable" }, { status: 404 })
    }

    const liveClass = await prisma.liveClass.create({
      data: {
        teacherId: auth.principal.teacherId,
        title,
        description: description || "",
        googleMeetLink,
        scheduledTime: new Date(scheduledTime),
        center: auth.principal.center,
        status: "SCHEDULED",
        liveClassStudents: { create: studentIds.map((studentId) => ({ studentId })) },
      },
      include: { liveClassStudents: { select: { studentId: true } } },
    })

    return NextResponse.json({ success: true, data: liveClass }, { status: 201 })
  } catch (error) {
    console.error("Error creating live class:", error)
    return NextResponse.json({ error: "Failed to create live class" }, { status: 500 })
  }
}
