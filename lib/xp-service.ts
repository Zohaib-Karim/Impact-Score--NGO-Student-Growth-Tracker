import { prisma } from "@/lib/prisma"
import { type Principal, findAccessibleStudent } from "@/lib/api-auth"

const XP_LEVEL_THRESHOLD = 1500

export interface AwardXpInput {
  studentId: string
  amount: number
  category: string
  note?: string
}

export async function awardStudentXp(principal: Principal, input: AwardXpInput) {
  const teacherId = principal.teacherId
  if (principal.role !== "TEACHER" || !teacherId) {
    return null
  }

  const student = await findAccessibleStudent(principal, input.studentId)
  if (!student) {
    return null
  }

  return prisma.$transaction(async (transaction) => {
    const current = await transaction.student.findUniqueOrThrow({
      where: { id: student.id },
      select: { xp: true },
    })
    const totalXP = current.xp + input.amount
    const updatedStudent = await transaction.student.update({
      where: { id: student.id },
      data: { xp: totalXP, level: Math.floor(totalXP / XP_LEVEL_THRESHOLD) + 1 },
      include: { user: { select: { name: true, email: true } } },
    })
    const xpTransaction = await transaction.xPTransaction.create({
      data: {
        studentId: student.id,
        teacherId,
        amount: input.amount,
        category: input.category,
        note: input.note,
      },
    })
    return { student: updatedStudent, transaction: xpTransaction }
  })
}
