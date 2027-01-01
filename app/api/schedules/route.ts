import { createSchedule, deleteSchedule, getSchedules } from "@/lib/schedule-api"

export const GET = getSchedules
export const POST = createSchedule
export const DELETE = deleteSchedule

