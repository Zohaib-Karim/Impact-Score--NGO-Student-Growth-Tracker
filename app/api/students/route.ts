import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { getPrincipal, requireRole, studentScopeWhere } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import { validateJson } from "@/lib/request-validation"

const createStudentSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(128),
  teacherId: z.string().min(1).max(100).optional(),
  parentId: z.string().min(1).max(100).optional(),
  center: z.string().trim().min(1).max(100).optional(),
}).strict()

export async function GET(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response

    const students = await prisma.student.findMany({
      where: studentScopeWhere(auth.principal),
      include: {
        user: { select: { name: true, email: true } },
        badges: true,
        goals: true,
        xpTransactions: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "asc" },
    })

    return NextResponse.json({ success: true, data: students })
  } catch (error) {
    console.error("Error fetching students:", error)
    return NextResponse.json({ error: "Failed to fetch students" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "ADMIN", "TEACHER")
    if (roleError) return roleError

    const input = await validateJson(request, createStudentSchema)
    if (input.response) return input.response
    const { name, email, password, parentId } = input.data
    const center = input.data.center ?? auth.principal.center

    if (center !== auth.principal.center) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const teacherId = auth.principal.role === "TEACHER"
      ? auth.principal.teacherId
      : input.data.teacherId
    if (!teacherId) {
      return NextResponse.json({ error: "Teacher ID is required" }, { status: 400 })
    }

    const teacher = await prisma.teacher.findFirst({
      where: { id: teacherId, center },
      select: { id: true },
    })
    if (!teacher) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 })
    }

    const parent = parentId
      ? await prisma.parent.findFirst({
          where: { id: parentId, center },
          select: { id: true },
        })
      : null
    if (parentId && !parent) {
      return NextResponse.json({ error: "Parent not found" }, { status: 404 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const student = await prisma.student.create({
      data: {
        teacher: { connect: { id: teacher.id } },
        center,
        ...(parent ? { parent: { connect: { id: parent.id } } } : {}),
        user: {
          create: { name, email, password: hashedPassword, role: "STUDENT" as const, center },
        },
      },
      include: { user: { select: { name: true, email: true } } },
    })

    return NextResponse.json({ success: true, data: student }, { status: 201 })
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "User already exists" }, { status: 409 })
    }
    console.error("Error creating student:", error)
    return NextResponse.json({ error: "Failed to create student" }, { status: 500 })
  }
}
