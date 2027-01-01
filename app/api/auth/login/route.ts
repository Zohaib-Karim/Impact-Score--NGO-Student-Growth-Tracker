import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { generateToken } from "@/lib/jwt"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { validateJson } from "@/lib/request-validation"

const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(128),
  role: z.enum(["ADMIN", "TEACHER", "STUDENT", "PARENT", "admin", "teacher", "student", "parent"]).optional(),
}).strict()

export async function POST(request: NextRequest) {
  try {
    const input = await validateJson(request, loginSchema)
    if (input.response) {
      return input.response
    }
    const { email, password, role } = input.data

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        teacher: { select: { id: true } },
        student: { select: { id: true } },
        parent: { select: { id: true } },
        admin: { select: { id: true } },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    const passwordMatch = await bcrypt.compare(password, user.password)
    if (!passwordMatch || (role && role.toUpperCase() !== user.role)) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      center: user.center,
    })

    const { password: _, ...userWithoutPassword } = user
    return NextResponse.json(
      { success: true, user: userWithoutPassword, token },
      { status: 200 }
    )
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json({ error: "Login failed" }, { status: 500 })
  }
}
