import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { findAccessibleStudent, getPrincipal, requireRole } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import { validateJson } from "@/lib/request-validation"

const updateSchema = z.object({
  level: z.number().int().min(1).max(100).optional(),
  xp: z.number().int().min(0).max(1_000_000).optional(),
  attendance: z.number().int().min(0).max(100).optional(),
}).strict().refine((data) => Object.keys(data).length > 0, "At least one field is required")

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response

    const student = await findAccessibleStudent(auth.principal, params.id)

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const data = await prisma.student.findUnique({
      where: { id: student.id },
      include: {
        user: { select: { name: true, email: true } },
        badges: true,
        goals: true,
      },
    })

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("Error fetching student:", error)
    return NextResponse.json({ error: "Failed to fetch student" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "ADMIN", "TEACHER")
    if (roleError) return roleError

    const student = await findAccessibleStudent(auth.principal, params.id)
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const input = await validateJson(request, updateSchema)
    if (input.response) return input.response
    const updatedStudent = await prisma.student.update({
      where: { id: student.id },
      data: input.data,
      include: { user: { select: { name: true, email: true } } },
    })

    return NextResponse.json({ success: true, data: updatedStudent })
  } catch (error) {
    console.error("Error updating student:", error)
    return NextResponse.json({ error: "Failed to update student" }, { status: 500 })
  }
}
