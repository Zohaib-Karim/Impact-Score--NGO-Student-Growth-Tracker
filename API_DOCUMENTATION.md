# ImpactScore Backend API Documentation

## Overview
REST API for the ImpactScore learning platform. All API routes require a valid JWT in the `Authorization: Bearer {token}` header except `POST /api/auth/login` and `POST /api/auth/register`. Role and ownership checks use the authenticated account; request IDs are never treated as proof of access.

Set `JWT_SECRET` to a random value of at least 32 characters before starting the app. Requests fail if it is missing or too short.

## Authentication

### Login
**POST** `/api/auth/login`

Request:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "success": true,
  "user": {
    "id": "user-id",
    "name": "User Name",
    "email": "user@example.com",
    "role": "STUDENT",
    "center": "Main Center"
  },
  "token": "jwt-token-here"
}
```
The returned user object does not contain a password or password hash. It includes the role-specific profile relation when one exists.
Role profiles are nested on the user (`user.student.id`, `user.teacher.id`, or `user.parent.id`); the signed `token` is required for every protected request.

### Register
**POST** `/api/auth/register`

Only `STUDENT` and `PARENT` are allowed for public registration. Student accounts are linked to an existing teacher at the selected center; registration returns `409` if none exists. Parent accounts are created with a parent profile. Staff accounts are created by an admin through the protected teacher/parent endpoints; the initial admin must be provisioned through a trusted seed or operator process.

Request:
```json
{
  "name": "New User",
  "email": "newuser@example.com",
  "password": "password123",
  "role": "STUDENT",
  "center": "Main Center"
}
```

## Students

### Get Accessible Students
**GET** `/api/students`

Headers: `Authorization: Bearer {token}`

Returns only the caller's student record, a parent's linked children, a teacher's assigned students, or students in an admin's center.

### Get Student Dashboard Data
**GET** `/api/students/get-data?studentId=student-id`

Headers: `Authorization: Bearer {token}`

When `studentId` is omitted, returns the authenticated student's own dashboard data. A parent or teacher may request a student only when that student is in their permitted scope.

### Create Student
**POST** `/api/students`

Headers: `Authorization: Bearer {token}`

Request:
```json
{
  "name": "Student Name",
  "email": "student@example.com",
  "password": "password123",
  "teacherId": "teacher-id",
  "parentId": "parent-id",
  "center": "Main Center"
}
```
`parentId` is optional and can only reference a parent in the same center. Teachers create students only for their own roster. Admins may create students only within their own center. A teacher ID supplied by a teacher is ignored.

## Teachers

### Get Teachers
**GET** `/api/teachers`

Headers: `Authorization: Bearer {token}`
Admin only; results are restricted to the admin's center.

### Create Teacher
**POST** `/api/teachers`

Headers: `Authorization: Bearer {token}`
Admin only; new staff records are restricted to the admin's center.

Request:
```json
{
  "name": "Teacher Name",
  "email": "teacher@example.com",
  "password": "password123",
  "subject": "Mathematics",
  "center": "Main Center"
}
```

## Parents

### Get Parents
**GET** `/api/parents`

Headers: `Authorization: Bearer {token}`

Admin only; results are limited to the admin's center and do not include password hashes.

### Create Parent
**POST** `/api/parents`

Headers: `Authorization: Bearer {token}`

Admin only. The parent's center must match the authenticated admin's center.

## Goals

### Get Goals
**GET** `/api/goals?studentId=student-id`

Headers: `Authorization: Bearer {token}`

Students can view their own goals; parents can view linked children's goals; teachers can view assigned students' goals; admins are limited to their center. A supplied student ID is checked against that scope.

### Create Goal
**POST** `/api/goals`

Headers: `Authorization: Bearer {token}`
Students can create goals for themselves. Teachers can create goals for assigned students; admins can create goals only within their center. Parents have read-only access.

Request:
```json
{
  "studentId": "student-id",
  "title": "Complete Math Chapter 5",
  "description": "Finish all exercises",
  "deadline": "2024-12-31"
}
```

### Update Goal
**PUT** `/api/goals`

Headers: `Authorization: Bearer {token}`
Updates are limited to goals belonging to a student in the caller's permitted scope.

Request:
```json
{
  "goalId": "goal-id",
  "progress": 75,
  "status": "ACTIVE"
}
```

## XP & Badges

### Award XP
**POST** `/api/xp/award`

Headers: `Authorization: Bearer {token}`

Request:
```json
{
  "studentId": "student-id",
  "amount": 100,
  "category": "homework",
  "note": "Completed homework assignment"
}
```

### Get Badges
**GET** `/api/badges?studentId=student-id`

Headers: `Authorization: Bearer {token}`
Results are restricted to students in the caller's permitted scope.

### Award Badge
**POST** `/api/badges`

Headers: `Authorization: Bearer {token}`
Teachers may award badges only to their assigned students.

Request:
```json
{
  "studentId": "student-id",
  "name": "Perfect Attendance",
  "description": "100% attendance",
  "icon": "🎯"
}
```

## Schedules

### Get Schedules
**GET** `/api/schedule?studentId=student-id`

Headers: `Authorization: Bearer {token}`
Results are scoped to the caller: student, linked children, teacher roster, or admin center. The plural `/api/schedules` path is a compatibility alias for the same persistent schedule handlers; schedule filters do not grant access.

### Create Schedule
**POST** `/api/schedule`

Headers: `Authorization: Bearer {token}`
Teachers can create schedules only for their own assigned students. The teacher ID and center come from the authenticated account.

### Delete Schedule
**DELETE** `/api/schedules?scheduleId=schedule-id`

Headers: `Authorization: Bearer {token}`

Teachers can delete only schedules they own.

Request:
```json
{
  "subject": "Mathematics",
  "dayOfWeek": 1,
  "startTime": "09:00",
  "endTime": "10:00",
  "room": "Room 101",
  "center": "Main Center",
  "studentIds": ["student-id-1", "student-id-2"]
}
```

## Live Classes

### Get Live Classes
**GET** `/api/live-classes?studentId=student-id`

Headers: `Authorization: Bearer {token}`
Results are limited to the caller's own classes, linked children's classes, assigned students, or admin center.

### Create Live Class
**POST** `/api/live-classes`

Headers: `Authorization: Bearer {token}`
Teacher profile and center are taken from the token. Assigned student IDs must belong to the teacher.

Request:
```json
{
  "title": "Introduction to Algebra",
  "description": "Learn the basics",
  "googleMeetLink": "https://meet.google.com/...",
  "scheduledTime": "2024-12-20T10:00:00Z",
  "center": "Main Center",
  "studentIds": ["student-id-1", "student-id-2"]
}
```

## Study Materials

### Get Study Materials
**GET** `/api/study-materials?studentId=student-id`

Headers: `Authorization: Bearer {token}`
Results are limited to materials assigned to students in the caller's scope.

### Upload Study Material
**POST** `/api/study-materials`

Headers: `Authorization: Bearer {token}`
Only teachers can upload materials; the authenticated teacher and center are used. Student IDs must belong to that teacher.

Request:
```json
{
  "title": "Algebra Basics",
  "description": "Chapter 1",
  "category": "CLASS_NOTES",
  "fileUrl": "https://example.com/file.pdf",
  "fileName": "algebra-basics.pdf",
  "fileType": "pdf",
  "center": "Main Center",
  "studentIds": ["student-id-1", "student-id-2"]
}
```

## Attendance

### Get Attendance Records
**GET** `/api/attendance?studentId=student-id&startDate=2024-01-01&endDate=2024-12-31`

Headers: `Authorization: Bearer {token}`
Results include only students in the caller's scope.

### Mark Attendance
**POST** `/api/attendance`

Headers: `Authorization: Bearer {token}`
Only teachers can mark attendance for their assigned students.

Request:
```json
{
  "studentId": "student-id",
  "date": "2024-12-20",
  "status": "PRESENT",
  "notes": "Present"
}
```

## Analytics

### Center Analytics
**GET** `/api/analytics`

Headers: `Authorization: Bearer {token}`

Admin only; aggregates are limited to the admin's center.

### Get Student Analytics
**GET** `/api/analytics/students?studentId=student-id`

Headers: `Authorization: Bearer {token}`
The requested student must be the caller, a linked child, an assigned student, or within the admin's center.

Response includes:
- Student info
- Badges earned
- Goals progress
- Attendance percentage
- XP breakdown by category

## AI Study Buddy

### Read chat history
**GET** `/api/ai-chat`

Headers: `Authorization: Bearer {token}`

Student only. The student ID comes from the authenticated account.

### Send a message
**POST** `/api/ai-chat`

Headers: `Authorization: Bearer {token}`

Student only. Request body:

```json
{
  "message": "Explain photosynthesis",
  "language": "en"
}
```

Messages are limited to 2,000 characters and persisted for the authenticated student.
The route permits up to 10 messages per student per minute. Configure `GEMINI_MODEL` (the example uses `gemini-3.5-flash-lite`); if Gemini is unavailable, the persisted reply is explicitly labeled as a fallback and the failure log omits the message and provider response.
The response includes `data.isFallback` so clients can distinguish fallback replies programmatically.

## Environment and verification

Required server configuration:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="<at-least-32-random-characters>"
```

The seed script additionally requires `SEED_ADMIN_PASSWORD`, `SEED_TEACHER_PASSWORD`, `SEED_STUDENT_PASSWORD`, `SEED_PARENT_PASSWORD`, and `SEED_STUDENT2_PASSWORD`, each at least 12 characters.

Use `npx tsc --noEmit`, `npm run build`, and `npm run test:api` for local verification. The API test suite requires a running server and a disposable seeded SQLite database.

## Compatibility Endpoints

The following older paths share the same authenticated, persistent handlers as the canonical routes:

- `POST /api/students/add-goal` → `POST /api/goals`
- `POST /api/students/add-badge` and `POST /api/badges/award` → `POST /api/badges`
- `POST /api/students/update-xp` → `POST /api/xp/award`
- `GET|POST /api/schedules` and `DELETE /api/schedules` → the shared schedule handlers used by `/api/schedule`

`/api/demo` is not part of the public API.

## Error Responses

Authentication and authorization errors return an `error` message with HTTP status `401` or `403`. Validation errors return `400` and may include field paths:

```json
{
  "error": "Invalid request",
  "issues": [
    { "path": ["field"], "message": "Required" }
  ]
}
```

Other errors return `{ "error": "Error message" }` with an appropriate HTTP status.

## Authentication Roles

- **ADMIN**: Management endpoints and student data in the admin's own center
- **TEACHER**: Assigned students and teacher-owned resources only
- **STUDENT**: Own student record and resources only
- **PARENT**: Linked children's data only; read-only access

The API verifies the user and role from the signed token and current database record. Role values, teacher IDs, and student IDs supplied by the client do not grant access. Public registration cannot create staff accounts.

## Database Models

### User
- id, name, email, password, role, center, createdAt, updatedAt

### Student
- id, userId, teacherId, parentId, level, xp, attendance, center, createdAt, updatedAt

### Teacher
- id, userId, center, subject, createdAt, updatedAt

### Parent
- id, userId, center, createdAt, updatedAt

### Badge
- id, studentId, name, description, icon, earnedDate, createdAt, updatedAt

### Goal
- id, studentId, title, description, progress, deadline, status, createdAt, updatedAt

### XPTransaction
- id, studentId, teacherId, amount, category, note, date, createdAt, updatedAt

### Schedule
- id, teacherId, subject, dayOfWeek, startTime, endTime, room, center, createdAt, updatedAt

### LiveClass
- id, teacherId, title, description, googleMeetLink, scheduledTime, center, status, createdAt, updatedAt

### StudyMaterial
- id, teacherId, title, description, category, fileUrl, fileName, fileType, center, uploadedAt, createdAt, updatedAt

### Attendance
- id, studentId, date, status, notes, createdAt, updatedAt

## XP System

- **Level Threshold**: 1500 XP per level
- **Level Formula**: `floor(totalXP / 1500) + 1`
- **XP Categories**: homework, participation, test, attendance, project, quiz, extra_credit

## Getting Started

1. Configure a random `JWT_SECRET` of at least 32 characters.
2. Sign in to receive a JWT.
3. The frontend stores the token for the session and the shared API client sends it as a Bearer header. A `401` clears the session; a `403` is surfaced to the page.
4. Use only the resources permitted for the authenticated account.

## Example Usage

```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$LOGIN_EMAIL\",\"password\":\"$LOGIN_PASSWORD\",\"role\":\"STUDENT\"}"

# Get students (with token)
curl -X GET http://localhost:3000/api/students \
  -H "Authorization: Bearer YOUR_TOKEN"

# Award XP
curl -X POST http://localhost:3000/api/xp/award \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"studentId":"s1","amount":100,"category":"homework"}'
```

