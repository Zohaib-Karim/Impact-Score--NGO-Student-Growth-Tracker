import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { getPrincipal, requireRole } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import { validateJson } from "@/lib/request-validation"

const createTeacherSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(128),
  subject: z.string().trim().max(100).optional(),
  center: z.string().trim().min(1).max(100).optional(),
}).strict()

export async function GET(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "ADMIN")
    if (roleError) return roleError

    const teachers = await prisma.teacher.findMany({
      where: { center: auth.principal.center },
      include: {
        user: { select: { name: true, email: true } },
        students: true,
        schedules: true,
        liveClasses: true,
      },
    })

    return NextResponse.json({ success: true, data: teachers }, { status: 200 })
  } catch (error) {
    console.error("Error fetching teachers:", error)
    return NextResponse.json({ error: "Failed to fetch teachers" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getPrincipal(request)
    if (auth.response) return auth.response
    const roleError = requireRole(auth.principal, "ADMIN")
    if (roleError) return roleError

    const input = await validateJson(request, createTeacherSchema)
    if (input.response) return input.response
    const { name, email, password, subject } = input.data
    const center = input.data.center ?? auth.principal.center
    if (center !== auth.principal.center) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const teacher = await prisma.teacher.create({
      data: {
        subject: subject || "",
        center,
        user: {
          create: { name, email, password: hashedPassword, role: "TEACHER", center },
        },
      },
      include: {
        user: { select: { name: true, email: true } },
      },
    })

    return NextResponse.json({ success: true, data: teacher }, { status: 201 })
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "User already exists" }, { status: 409 })
    }
    console.error("Error creating teacher:", error)
    return NextResponse.json({ error: "Failed to create teacher" }, { status: 500 })
  }
}

