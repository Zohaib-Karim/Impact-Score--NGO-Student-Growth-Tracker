import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { findAccessibleStudent, getPrincipal, requireRole, studentScopeWhere } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import { validateJson } from "@/lib/request-validation"

const createGoalSchema = z.object({
  studentId: z.string().min(1).max(100),
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).optional(),
  deadline: z.string().min(1).max(40).refine((value) => Number.isFinite(Date.parse(value))),
}).strict()

const updateGoalSchema = z.object({
  goalId: z.string().min(1).max(100),
  progress: z.number().int().min(0).max(100).optional(),
  status: z.enum(["ACTIVE", "COMPLETED", "ABANDONED"]).optional(),
}).strict().refine((data) => data.progress !== undefined || data.status !== undefined, "No goal changes provided")

export async function GET(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response

    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get("studentId")
    if (studentId && !z.string().min(1).max(100).safeParse(studentId).success) {
      return NextResponse.json({ error: "Invalid student ID" }, { status: 400 })
    }
    const where: { studentId?: string; student?: { is: ReturnType<typeof studentScopeWhere> } } = {}
    if (studentId) {
      const student = await findAccessibleStudent(auth.principal, studentId)
      if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 })
      where.studentId = student.id
    } else {
      where.student = { is: studentScopeWhere(auth.principal) }
    }

    const goals = await prisma.goal.findMany({
      where,
      orderBy: { deadline: "asc" },
    })

    return NextResponse.json({ success: true, data: goals }, { status: 200 })
  } catch (error) {
    console.error("Error fetching goals:", error)
    return NextResponse.json({ error: "Failed to fetch goals" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "ADMIN", "TEACHER", "STUDENT")
    if (roleError) return roleError

    const input = await validateJson(request, createGoalSchema)
    if (input.response) return input.response
    const { studentId, title, description, deadline } = input.data
    const student = await findAccessibleStudent(auth.principal, studentId)
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const goal = await prisma.goal.create({
      data: {
        studentId,
        title,
        description: description || "",
        deadline: new Date(deadline),
        status: "ACTIVE",
      },
    })

    return NextResponse.json({ success: true, data: goal }, { status: 201 })
  } catch (error) {
    console.error("Error creating goal:", error)
    return NextResponse.json({ error: "Failed to create goal" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "ADMIN", "TEACHER", "STUDENT")
    if (roleError) return roleError

    const input = await validateJson(request, updateGoalSchema)
    if (input.response) return input.response
    const { goalId, progress, status } = input.data
    const existingGoal = await prisma.goal.findUnique({
      where: { id: goalId },
      select: { id: true, studentId: true },
    })
    if (!existingGoal || !(await findAccessibleStudent(auth.principal, existingGoal.studentId))) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 })
    }

    const goal = await prisma.goal.update({
      where: { id: existingGoal.id },
      data: {
        progress: progress !== undefined ? Math.min(100, progress) : undefined,
        status: status || undefined,
      },
    })

    return NextResponse.json({ success: true, data: goal }, { status: 200 })
  } catch (error) {
    console.error("Error updating goal:", error)
    return NextResponse.json({ error: "Failed to update goal" }, { status: 500 })
  }
}
