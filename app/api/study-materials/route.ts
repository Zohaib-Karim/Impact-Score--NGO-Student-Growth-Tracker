import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { findAccessibleStudent, getPrincipal, requireRole, studentScopeWhere } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"
import { validateJson } from "@/lib/request-validation"

const createMaterialSchema = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).optional(),
  category: z.enum(["CLASS_NOTES", "ASSIGNMENTS", "REFERENCE_BOOKS", "VIDEOS", "QUIZZES"]),
  fileUrl: z.string().url().max(2048).refine((value) => new URL(value).protocol === "https:"),
  fileName: z.string().trim().min(1).max(255).default("document"),
  fileType: z.string().trim().min(1).max(50).default("pdf"),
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
    let where
    if (studentId) {
      const student = await findAccessibleStudent(auth.principal, studentId)
      if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 })
      where = { studyMaterialStudents: { some: { studentId: student.id } } }
    } else {
      const students = await prisma.student.findMany({
        where: studentScopeWhere(auth.principal),
        select: { id: true },
      })
      where = { studyMaterialStudents: { some: { studentId: { in: students.map(({ id }) => id) } } } }
    }

    const materials = await prisma.studyMaterial.findMany({
      where,
      include: {
        teacher: { select: { user: { select: { name: true } } } },
        studyMaterialStudents: { select: { studentId: true } },
      },
      orderBy: { uploadedAt: "desc" },
    })
    return NextResponse.json({ success: true, data: materials }, { status: 200 })
  } catch (error) {
    console.error("Error fetching study materials:", error)
    return NextResponse.json({ error: "Failed to fetch materials" }, { status: 500 })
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

    const input = await validateJson(request, createMaterialSchema)
    if (input.response) return input.response
    const { title, description, category, fileUrl, fileName, fileType, studentIds } = input.data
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

    const material = await prisma.studyMaterial.create({
      data: {
        teacherId: auth.principal.teacherId,
        title,
        description: description || "",
        category,
        fileUrl,
        fileName,
        fileType,
        center: auth.principal.center,
        studyMaterialStudents: { create: studentIds.map((studentId) => ({ studentId })) },
      },
      include: { studyMaterialStudents: { select: { studentId: true } } },
    })

    return NextResponse.json({ success: true, data: material }, { status: 201 })
  } catch (error) {
    console.error("Error creating study material:", error)
    return NextResponse.json({ error: "Failed to upload material" }, { status: 500 })
  }
}
