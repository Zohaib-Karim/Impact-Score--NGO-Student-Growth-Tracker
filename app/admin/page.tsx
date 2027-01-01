"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Users, Award, Building, BarChart3, Download, LogOut, UserPlus, Settings } from "lucide-react"
import { apiClient, getStoredUser, logout } from "@/lib/api-client"
import type { AdminAnalytics, SessionUser, StudentRecord } from "@/lib/api-client"

export default function AdminDashboard() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null)
  const [teachers, setTeachers] = useState<Array<{ id: string }>>([])
  const [students, setStudents] = useState<StudentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const currentUser = getStoredUser()
    if (!currentUser || currentUser.role !== "ADMIN") {
      logout()
      return
    }
    setUser(currentUser)
    void loadDashboard()
  }, [])

  const loadDashboard = async () => {
    setLoading(true)
    try {
      const [analyticsResponse, teachersResponse, studentsResponse] = await Promise.all([
        apiClient.getAnalytics(),
        apiClient.getTeachers(),
        apiClient.getStudents(),
      ])
      setAnalytics(analyticsResponse.data)
      setTeachers(teachersResponse.data)
      setStudents(studentsResponse.data)
    } catch (error) {
      console.error("Error loading admin dashboard:", error)
      setError(error instanceof Error ? error.message : "Failed to load dashboard")
    } finally {
      setLoading(false)
    }
  }

  const goals = students.flatMap((student) => student.goals)
  const averageGoalProgress = goals.length
    ? Math.round(goals.reduce((total, goal) => total + goal.progress, 0) / goals.length)
    : 0
  const averageXP = analytics && analytics.totalStudents
    ? Math.round(analytics.totalXP / analytics.totalStudents)
    : 0

  if (!user) {
    return <div>Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-gray-600">Welcome back, {user.name}</p>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant="secondary">Admin</Badge>
              <Button variant="outline" onClick={logout}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {error && <p role="alert" className="mb-6 text-red-700">{error}</p>}
        {loading && <p className="mb-6 text-gray-600">Loading dashboard data...</p>}
        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Students</p>
                  <p className="text-3xl font-bold">{analytics?.totalStudents ?? "—"}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Teachers</p>
                  <p className="text-3xl font-bold">{loading ? "…" : teachers.length}</p>
                </div>
                <UserPlus className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total XP Earned</p>
                  <p className="text-3xl font-bold">{analytics?.totalXP.toLocaleString() ?? "—"}</p>
                </div>
                <Award className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Badges Awarded</p>
                  <p className="text-3xl font-bold">{analytics?.badgesAwarded ?? "—"}</p>
                </div>
                <Award className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="centers" className="space-y-6">
          <TabsList>
            <TabsTrigger value="centers">Centers</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="centers">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Centers Overview */}
              <Card>
                <CardHeader>
                  <CardTitle>Centers Overview</CardTitle>
                  <CardDescription>Performance in your center</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analytics && (
                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <h3 className="font-semibold">{user.center}</h3>
                          <p className="text-sm text-gray-600">
                            {analytics.totalStudents} students • {teachers.length} teachers
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{averageXP} XP</p>
                          <p className="text-sm text-gray-600">Avg per student</p>
                        </div>
                      </div>
                    )}
                    {!loading && !analytics && <p className="text-gray-600">No center data available.</p>}
                  </div>
                </CardContent>
              </Card>

              {/* Top Performers */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Performing Students</CardTitle>
                  <CardDescription>Within your center</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(analytics?.topStudents ?? []).map((student, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-semibold text-blue-600">#{index + 1}</span>
                          </div>
                          <div>
                            <p className="font-semibold">{student.name}</p>
                            <p className="text-sm text-gray-600">{student.center}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{student.xp} XP</p>
                          <p className="text-sm text-gray-600">{student.badges} badges</p>
                        </div>
                      </div>
                    ))}
                    {!loading && analytics?.topStudents.length === 0 && (
                      <p className="text-gray-600">No student data available.</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Overall Progress</CardTitle>
                  <CardDescription>Key performance indicators</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">Attendance Rate</span>
                      <span className="text-sm text-gray-600">{analytics?.averageAttendance ?? 0}%</span>
                    </div>
                    <Progress value={analytics?.averageAttendance ?? 0} className="h-2" />
                  </div>

                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">Average Goal Progress</span>
                      <span className="text-sm text-gray-600">{averageGoalProgress}%</span>
                    </div>
                    <Progress value={averageGoalProgress} className="h-2" />
                  </div>

                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">Monthly Student Growth</span>
                      <span className="text-sm text-gray-600">{analytics?.monthlyGrowth ?? 0}%</span>
                    </div>
                    <Progress value={Math.max(0, Math.min(100, analytics?.monthlyGrowth ?? 0))} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Monthly Trends</CardTitle>
                  <CardDescription>Growth over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <span className="text-sm font-medium">Monthly student growth</span>
                      <span className="text-green-600 font-semibold">{analytics?.monthlyGrowth ?? 0}%</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span className="text-sm font-medium">Total XP</span>
                      <span className="text-blue-600 font-semibold">{analytics?.totalXP.toLocaleString() ?? 0} XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                      <span className="text-sm font-medium">Badges awarded</span>
                      <span className="text-purple-600 font-semibold">{analytics?.badgesAwarded ?? 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="reports">
            <Card>
              <CardHeader>
                <CardTitle>Generate Reports</CardTitle>
                <CardDescription>Download detailed analytics and impact reports</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold">Available Reports</h3>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <h4 className="font-medium">Student Progress Report</h4>
                          <p className="text-sm text-gray-600">Detailed progress for all students</p>
                        </div>
                        <Button size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </Button>
                      </div>

                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <h4 className="font-medium">Center Performance</h4>
                          <p className="text-sm text-gray-600">Comparative analysis by center</p>
                        </div>
                        <Button size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </Button>
                      </div>

                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <h4 className="font-medium">Impact Summary</h4>
                          <p className="text-sm text-gray-600">Overall impact metrics</p>
                        </div>
                        <Button size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold">Custom Report</h3>
                    <div className="space-y-3">
                      <Select>
                        <SelectTrigger>
                          <SelectValue placeholder="Select center" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={user.center}>{user.center}</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select>
                        <SelectTrigger>
                          <SelectValue placeholder="Select time period" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="week">Last Week</SelectItem>
                          <SelectItem value="month">Last Month</SelectItem>
                          <SelectItem value="quarter">Last Quarter</SelectItem>
                          <SelectItem value="year">Last Year</SelectItem>
                        </SelectContent>
                      </Select>

                      <Button className="w-full">
                        <BarChart3 className="h-4 w-4 mr-2" />
                        Generate Custom Report
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>System Settings</CardTitle>
                <CardDescription>Manage system-wide configurations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="font-semibold">XP & Badge Settings</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm">Attendance XP</span>
                          <span className="text-sm font-medium">10 XP</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm">Homework Completion</span>
                          <span className="text-sm font-medium">25 XP</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm">Good Behavior</span>
                          <span className="text-sm font-medium">15 XP</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-semibold">Center Management</h3>
                      <Button variant="outline" className="w-full bg-transparent">
                        <Building className="h-4 w-4 mr-2" />
                        Add New Center
                      </Button>
                      <Button variant="outline" className="w-full bg-transparent">
                        <Settings className="h-4 w-4 mr-2" />
                        Manage Centers
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
