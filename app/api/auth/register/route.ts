import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { generateToken } from "@/lib/jwt"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { validateJson } from "@/lib/request-validation"

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(128),
  role: z.enum(["STUDENT", "PARENT", "student", "parent"]).transform((role) => role.toUpperCase() as "STUDENT" | "PARENT"),
  center: z.string().trim().min(1).max(100).default("Main Center"),
}).strict()

export async function POST(request: NextRequest) {
  try {
    const input = await validateJson(request, registerSchema)
    if (input.response) {
      return input.response
    }
    const { name, email, password, role, center } = input.data

    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 400 })
    }

    const teacher = role === "STUDENT"
      ? await prisma.teacher.findFirst({ where: { center }, orderBy: { createdAt: "asc" }, select: { id: true } })
      : null
    if (role === "STUDENT" && !teacher) {
      return NextResponse.json({ error: "Student registration is unavailable for this center" }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const newUser = await prisma.$transaction(async (transaction) => {
      return transaction.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role,
          center,
          ...(role === "STUDENT" && teacher
            ? { student: { create: { teacherId: teacher.id, center } } }
            : { parent: { create: { center } } }),
        },
        include: {
          student: { select: { id: true } },
          parent: { select: { id: true } },
        },
      })
    })

    const token = generateToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      center: newUser.center,
    })

    const { password: _, ...userWithoutPassword } = newUser
    return NextResponse.json(
      { success: true, user: userWithoutPassword, token },
      { status: 201 }
    )
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "User already exists" }, { status: 409 })
    }
    console.error("Registration error:", error)
    return NextResponse.json({ error: "Registration failed" }, { status: 500 })
  }
}
