import assert from "node:assert/strict"
import test from "node:test"

const baseUrl = process.env.API_TEST_BASE_URL || "http://localhost:3000"
const credentials = {
  ADMIN: { email: "admin@demo.com", password: process.env.SEED_ADMIN_PASSWORD },
  TEACHER: { email: "teacher@demo.com", password: process.env.SEED_TEACHER_PASSWORD },
  STUDENT: { email: "student@demo.com", password: process.env.SEED_STUDENT_PASSWORD },
  PARENT: { email: "parent@demo.com", password: process.env.SEED_PARENT_PASSWORD },
}

async function request(path, { token, method = "GET", body } = {}) {
  const headers = new Headers()
  if (token) headers.set("Authorization", `Bearer ${token}`)
  if (body !== undefined) headers.set("Content-Type", "application/json")
  return fetch(new URL(path, baseUrl), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

async function responseJson(response) {
  return response.json()
}

test("login and four-role API access stay scoped", async () => {
  for (const [role, account] of Object.entries(credentials)) {
    assert.ok(account.password, `Set SEED_${role}_PASSWORD for API tests`)
  }

  const sessions = {}
  for (const [role, account] of Object.entries(credentials)) {
    const response = await request("/api/auth/login", {
      method: "POST",
      body: { ...account, role },
    })
    assert.equal(response.status, 200, `${role} login`)
    const payload = await responseJson(response)
    assert.equal(payload.user.role, role)
    assert.ok(payload.token)
    assert.equal(Object.hasOwn(payload.user, "password"), false)
    assert.equal(Object.hasOwn(payload.user, "passwordHash"), false)
    sessions[role] = payload
  }

  const anonymous = await request("/api/students")
  assert.equal(anonymous.status, 401)

  const adminAnalytics = await request("/api/analytics", { token: sessions.ADMIN.token })
  assert.equal(adminAnalytics.status, 200)
  const adminStudents = await request("/api/students", { token: sessions.ADMIN.token })
  assert.equal(adminStudents.status, 200)

  const teacherStudentsResponse = await request("/api/students", { token: sessions.TEACHER.token })
  assert.equal(teacherStudentsResponse.status, 200)
  const teacherStudents = (await responseJson(teacherStudentsResponse)).data
  assert.equal(teacherStudents.length, 2)
  const studentId = sessions.STUDENT.user.student.id
  assert.ok(teacherStudents.some((student) => student.id === studentId))

  const studentDataResponse = await request("/api/students/get-data", { token: sessions.STUDENT.token })
  assert.equal(studentDataResponse.status, 200)
  const studentData = (await responseJson(studentDataResponse)).data
  assert.equal(studentData.id, studentId)

  const parentStudentsResponse = await request("/api/students", { token: sessions.PARENT.token })
  assert.equal(parentStudentsResponse.status, 200)
  const parentStudents = (await responseJson(parentStudentsResponse)).data
  assert.equal(parentStudents.length, 2)
  assert.ok(parentStudents.every((student) => student.parentId === sessions.PARENT.user.parent.id))

  const crossRoleRequests = [
    request("/api/analytics", { token: sessions.TEACHER.token }),
    request("/api/analytics", { token: sessions.STUDENT.token }),
    request("/api/teachers", { token: sessions.PARENT.token }),
    request("/api/goals", {
      token: sessions.PARENT.token,
      method: "POST",
      body: {
        studentId,
        title: "Unauthorized parent goal",
        deadline: new Date(Date.now() + 86_400_000).toISOString(),
      },
    }),
  ]
  for (const response of await Promise.all(crossRoleRequests)) {
    assert.equal(response.status, 403)
  }

  const selfGoal = await request("/api/goals", {
    token: sessions.STUDENT.token,
    method: "POST",
    body: {
      studentId,
      title: "Student-owned test goal",
      deadline: new Date(Date.now() + 86_400_000).toISOString(),
    },
  })
  assert.equal(selfGoal.status, 201)

  const unlinkedStudent = await request("/api/auth/register", {
    method: "POST",
    body: {
      name: "Unlinked test student",
      email: `unlinked-${Date.now()}@example.com`,
      password: "temporary-test-password",
      role: "STUDENT",
      center: "Main Center",
    },
  })
  assert.equal(unlinkedStudent.status, 201)
  const unlinkedStudentId = (await responseJson(unlinkedStudent)).user.student.id
  const parentCrossStudent = await request(`/api/students/${unlinkedStudentId}`, {
    token: sessions.PARENT.token,
  })
  assert.equal(parentCrossStudent.status, 404)

  const adminRegistration = await request("/api/auth/register", {
    method: "POST",
    body: {
      name: "Public admin attempt",
      email: `admin-attempt-${Date.now()}@example.com`,
      password: "temporary-test-password",
      role: "ADMIN",
      center: "Main Center",
    },
  })
  assert.equal(adminRegistration.status, 400)

  for (let index = 0; index < 10; index += 1) {
    const chatResponse = await request("/api/ai-chat", {
      token: sessions.STUDENT.token,
      method: "POST",
      body: { message: `Rate limit test ${index}`, language: "en" },
    })
    assert.equal(chatResponse.status, 200)
    const chatPayload = await responseJson(chatResponse)
    assert.equal(chatPayload.data.isFallback, true)
    assert.match(chatPayload.data.aiResponse, /^Fallback reply:/)
  }

  const rateLimitedChat = await request("/api/ai-chat", {
    token: sessions.STUDENT.token,
    method: "POST",
    body: { message: "One extra request", language: "en" },
  })
  assert.equal(rateLimitedChat.status, 429)
})
