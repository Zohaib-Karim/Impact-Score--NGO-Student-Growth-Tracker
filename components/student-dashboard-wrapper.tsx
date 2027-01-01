"use client"

import { useState, useEffect } from "react"
import StudentDashboardContent from "./student-dashboard-content"
import { getStoredUser, logout } from "@/lib/api-client"
import type { SessionUser } from "@/lib/api-client"

export function StudentDashboardWrapper() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const currentUser = getStoredUser()
    if (currentUser?.role !== "STUDENT") {
      logout()
      setIsLoading(false)
      return
    }
    setUser(currentUser)
    setIsLoading(false)
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-600 to-pink-600">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-bounce">🚀</div>
          <p className="text-white text-xl font-bold">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return <StudentDashboardContent />
}
