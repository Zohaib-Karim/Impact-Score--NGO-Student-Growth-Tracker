const API_BASE = "/api"

export type UserRole = "ADMIN" | "TEACHER" | "STUDENT" | "PARENT"

export interface SessionUser {
  id: string
  name: string
  email: string
  role: UserRole
  center: string
  teacher?: { id: string }
  student?: { id: string }
  parent?: { id: string }
  admin?: { id: string }
}

export interface ApiResponse<T> {
  success: true
  data: T
}

export interface StudentRecord {
  id: string
  level: number
  xp: number
  attendance: number
  center: string
  user: { name: string; email: string }
  badges: Array<{ id: string; name: string; description: string; icon: string; earnedDate: string }>
  goals: Array<{
    id: string
    title: string
    description: string | null
    progress: number
    deadline: string
    status: string
  }>
  xpTransactions: Array<{ id: string; amount: number; category: string; note: string | null; createdAt: string }>
}

export interface StudentDashboardData {
  id: string
  name: string
  level: number
  xp: number
  nextLevelXP: number
  totalBadges: number
  streak: number | null
  rank: number
  attendance: number
  center: string
  badges: StudentRecord["badges"]
  goals: StudentRecord["goals"]
  xpTransactions: Array<{ id: string; amount: number; category: string; note: string | null; createdAt: string }>
}

export interface StudentAnalytics {
  student: { id: string; name: string; level: number; totalXP: number }
  badges: { total: number; list: StudentRecord["badges"] }
  goals: { total: number; completed: number; pending: number; list: StudentRecord["goals"] }
  attendance: { total: number; present: number; percentage: number }
  xp: {
    total: number
    byCategory: Record<string, number>
    transactions: StudentDashboardData["xpTransactions"]
  }
}

export interface AdminAnalytics {
  totalStudents: number
  totalXP: number
  averageAttendance: number
  badgesAwarded: number
  monthlyGrowth: number
  topStudents: Array<{
    id: string
    name: string
    xp: number
    level: number
    center: string
    badges: number
  }>
}

export interface ScheduleRecord {
  id: string
  subject: string
  dayOfWeek: number
  startTime: string
  endTime: string
  room: string
  studentIds: string[]
  teacher?: { user: { name: string } }
}

export interface LiveClassRecord {
  id: string
  title: string
  description: string
  googleMeetLink: string
  scheduledTime: string
  teacher: { user: { name: string } }
}

export interface StudyMaterialRecord {
  id: string
  title: string
  description: string | null
  category: "CLASS_NOTES" | "ASSIGNMENTS" | "REFERENCE_BOOKS" | "VIDEOS" | "QUIZZES"
  fileUrl: string
  fileName: string
  uploadedAt: string
}

export interface ChatHistoryMessage {
  id: string
  role: "USER" | "ASSISTANT"
  content: string
  createdAt: string
}

export class ApiClientError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = "ApiClientError"
  }
}

function clearStoredSession() {
  localStorage.removeItem("user")
  localStorage.removeItem("token")
}

export function getStoredUser(): SessionUser | null {
  if (typeof window === "undefined") return null
  const userData = localStorage.getItem("user")
  if (!userData) return null

  try {
    return JSON.parse(userData) as SessionUser
  } catch {
    clearStoredSession()
    return null
  }
}

export function logout() {
  if (typeof window === "undefined") return
  clearStoredSession()
  window.location.assign("/")
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  authenticated = true,
): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  if (authenticated && typeof window !== "undefined") {
    const token = localStorage.getItem("token")
    if (token) headers.set("Authorization", `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  let payload: { error?: string } & Record<string, unknown>
  try {
    payload = await response.json()
  } catch {
    throw new ApiClientError("The server returned an invalid response", response.status)
  }

  if (!response.ok) {
    if (response.status === 401 && authenticated && typeof window !== "undefined") {
      clearStoredSession()
      window.location.assign("/")
    }
    throw new ApiClientError(payload.error || `Request failed (${response.status})`, response.status)
  }

  return payload as T
}

function withQuery(path: string, params: Record<string, string | undefined>) {
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value) searchParams.set(key, value)
  }
  const query = searchParams.toString()
  return query ? `${path}?${query}` : path
}

export const apiClient = {
  login: (email: string, password: string, role: string) =>
    request<{ success: true; user: SessionUser; token: string }>(
      "/auth/login",
      { method: "POST", body: JSON.stringify({ email, password, role }) },
      false,
    ),

  register: (name: string, email: string, password: string, role: string, center: string) =>
    request<{ success: true; user: SessionUser; token: string }>(
      "/auth/register",
      { method: "POST", body: JSON.stringify({ name, email, password, role, center }) },
      false,
    ),

  getStudents: () => request<ApiResponse<StudentRecord[]>>("/students"),

  getStudent: (id: string) => request<ApiResponse<StudentRecord>>(`/students/${encodeURIComponent(id)}`),

  getStudentData: (studentId?: string) =>
    request<ApiResponse<StudentDashboardData>>(withQuery("/students/get-data", { studentId })),

  getStudentAnalytics: (studentId?: string) =>
    request<ApiResponse<StudentAnalytics>>(withQuery("/analytics/students", { studentId })),

  getTeachers: () => request<ApiResponse<Array<{ id: string; user: { name: string }; students: unknown[] }>>>("/teachers"),

  getAnalytics: () => request<ApiResponse<AdminAnalytics>>("/analytics"),

  getSchedules: (studentId?: string) =>
    request<ApiResponse<ScheduleRecord[]>>(withQuery("/schedules", { studentId })),

  createSchedule: (input: {
    studentIds: string[]
    subject: string
    dayOfWeek: number
    startTime: string
    endTime: string
    room: string
  }) =>
    request<ApiResponse<Record<string, unknown>>>("/schedules", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  deleteSchedule: (scheduleId: string) =>
    request<ApiResponse<{ message: string }>>(
      withQuery("/schedules", { scheduleId }),
      { method: "DELETE" },
    ),

  awardXP: (studentId: string, amount: number, category: string, note: string) =>
    request<ApiResponse<Record<string, unknown>>>("/xp/award", {
      method: "POST",
      body: JSON.stringify({ studentId, amount, category, note }),
    }),

  awardBadge: (studentId: string, name: string, description: string, icon: string) =>
    request<ApiResponse<Record<string, unknown>>>("/badges", {
      method: "POST",
      body: JSON.stringify({ studentId, name, description, icon }),
    }),

  createGoal: (studentId: string, title: string, description: string, deadline: string) =>
    request<ApiResponse<Record<string, unknown>>>("/goals", {
      method: "POST",
      body: JSON.stringify({ studentId, title, description, deadline }),
    }),

  getLiveClasses: (studentId?: string) =>
    request<ApiResponse<LiveClassRecord[]>>(withQuery("/live-classes", { studentId })),

  getStudyMaterials: (studentId?: string) =>
    request<ApiResponse<StudyMaterialRecord[]>>(withQuery("/study-materials", { studentId })),

  getChatHistory: () => request<ApiResponse<ChatHistoryMessage[]>>("/ai-chat"),

  sendChatMessage: (message: string, language: string) =>
    request<ApiResponse<{ aiResponse: string; isFallback: boolean }>>("/ai-chat", {
      method: "POST",
      body: JSON.stringify({ message, language }),
    }),
}
