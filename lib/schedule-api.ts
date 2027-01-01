import { type NextRequest, NextResponse } from "next/server"
import { type Prisma } from "@prisma/client"
import { z } from "zod"
import { findAccessibleStudent, getPrincipal, requireRole, studentScopeWhere } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import { validateJson } from "@/lib/request-validation"

const scheduleSchema = z.object({
  subject: z.string().trim().min(1).max(100),
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  startTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  endTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  room: z.string().trim().max(100).optional(),
  center: z.string().trim().max(100).optional(),
  studentIds: z.array(z.string().min(1).max(100)).min(1).max(100),
}).strict().refine((data) => new Set(data.studentIds).size === data.studentIds.length, "Student IDs must be unique")

export async function getSchedules(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const requestedStudentId = request.nextUrl.searchParams.get("studentId")
    if (requestedStudentId && !z.string().min(1).max(100).safeParse(requestedStudentId).success) {
      return NextResponse.json({ error: "Invalid student ID" }, { status: 400 })
    }
    let where: Prisma.ScheduleWhereInput

    if (auth.principal.role === "ADMIN") {
      where = { center: auth.principal.center }
    } else if (auth.principal.role === "TEACHER") {
      where = { teacherId: auth.principal.teacherId ?? "" }
    } else {
      const students = await prisma.student.findMany({
        where: studentScopeWhere(auth.principal),
        select: { id: true },
      })
      where = { scheduleStudents: { some: { studentId: { in: students.map(({ id }) => id) } } } }
    }

    if (requestedStudentId) {
      const student = await findAccessibleStudent(auth.principal, requestedStudentId)
      if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 })
      where = {
        ...where,
        scheduleStudents: { some: { studentId: student.id } },
      }
    }

    const schedules = await prisma.schedule.findMany({
      where,
      include: {
        teacher: { select: { user: { select: { name: true } } } },
        scheduleStudents: {
          include: { student: { select: { id: true, user: { select: { name: true } } } } },
        },
      },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    })

    return NextResponse.json({
      success: true,
      data: schedules.map((schedule) => ({
        ...schedule,
        teacherName: schedule.teacher.user.name,
        studentIds: schedule.scheduleStudents.map(({ student }) => student.id),
      })),
    })
  } catch (error) {
    console.error("Error fetching schedules:", error)
    return NextResponse.json({ error: "Failed to fetch schedules" }, { status: 500 })
  }
}

export async function createSchedule(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "TEACHER")
    if (roleError) return roleError
    if (!auth.principal.teacherId) {
      return NextResponse.json({ error: "Teacher profile not found" }, { status: 403 })
    }

    const input = await validateJson(request, scheduleSchema)
    if (input.response) return input.response
    const { subject, dayOfWeek, startTime, endTime, room, studentIds } = input.data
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

    const schedule = await prisma.schedule.create({
      data: {
        teacherId: auth.principal.teacherId,
        subject,
        dayOfWeek,
        startTime,
        endTime,
        room: room || "",
        center: auth.principal.center,
        scheduleStudents: { create: studentIds.map((studentId) => ({ studentId })) },
      },
      include: {
        teacher: { select: { user: { select: { name: true } } } },
        scheduleStudents: { select: { studentId: true } },
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        ...schedule,
        teacherName: schedule.teacher.user.name,
        studentIds: schedule.scheduleStudents.map(({ studentId }) => studentId),
      },
    }, { status: 201 })
  } catch (error) {
    console.error("Error creating schedule:", error)
    return NextResponse.json({ error: "Failed to create schedule" }, { status: 500 })
  }
}

export async function deleteSchedule(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "TEACHER")
    if (roleError) return roleError

    const scheduleId = request.nextUrl.searchParams.get("scheduleId")
    if (!scheduleId || !z.string().min(1).max(100).safeParse(scheduleId).success) {
      return NextResponse.json({ error: "Schedule ID is required" }, { status: 400 })
    }

    const schedule = await prisma.schedule.findFirst({
      where: { id: scheduleId, teacherId: auth.principal.teacherId },
      select: { id: true },
    })
    if (!schedule) {
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 })
    }

    await prisma.schedule.delete({ where: { id: schedule.id } })
    return NextResponse.json({ success: true, message: "Schedule deleted successfully" })
  } catch (error) {
    console.error("Error deleting schedule:", error)
    return NextResponse.json({ error: "Failed to delete schedule" }, { status: 500 })
  }
}
