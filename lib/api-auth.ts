import { type Prisma, type Role } from "@prisma/client"
import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { verifyToken } from "@/lib/jwt"

export interface Principal {
  userId: string
  role: Role
  center: string
  teacherId?: string
  studentId?: string
  parentId?: string
}

export type AuthenticationResult =
  | { principal: Principal; response?: never }
  | { principal?: never; response: NextResponse }

export async function getPrincipal(request: NextRequest): Promise<AuthenticationResult> {
  const authorization = request.headers.get("authorization")
  if (!authorization?.startsWith("Bearer ")) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
  }

  const payload = verifyToken(authorization.slice(7))
  if (!payload) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      role: true,
      center: true,
      teacher: { select: { id: true } },
      student: { select: { id: true } },
      parent: { select: { id: true } },
      admin: { select: { id: true } },
    },
  })

  if (!user || user.role !== payload.role) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
  }

  if (
    (user.role === "TEACHER" && !user.teacher) ||
    (user.role === "STUDENT" && !user.student) ||
    (user.role === "PARENT" && !user.parent) ||
    (user.role === "ADMIN" && !user.admin)
  ) {
    return { response: NextResponse.json({ error: "Account profile is missing" }, { status: 403 }) }
  }

  return {
    principal: {
      userId: user.id,
      role: user.role,
      center: user.center,
      teacherId: user.teacher?.id,
      studentId: user.student?.id,
      parentId: user.parent?.id,
    },
  }
}

export function requireRole(principal: Principal, ...roles: Role[]): NextResponse | null {
  if (!roles.includes(principal.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }
  return null
}

export function studentScopeWhere(principal: Principal): Prisma.StudentWhereInput {
  switch (principal.role) {
    case "ADMIN":
      return { center: principal.center }
    case "TEACHER":
      return { teacherId: principal.teacherId ?? "" }
    case "STUDENT":
      return { id: principal.studentId ?? "" }
    case "PARENT":
      return { parentId: principal.parentId ?? "" }
  }
}

export async function findAccessibleStudent(principal: Principal, studentId: string) {
  return prisma.student.findFirst({
    where: { id: studentId, ...studentScopeWhere(principal) },
  })
}

export async function findAccessibleStudentIds(principal: Principal): Promise<string[]> {
  const students = await prisma.student.findMany({
    where: studentScopeWhere(principal),
    select: { id: true },
  })
  return students.map(({ id }) => id)
}
