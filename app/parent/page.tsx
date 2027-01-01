"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Award, TrendingUp, Calendar, LogOut, MessageSquare, Target, Star } from "lucide-react"
import { apiClient, getStoredUser, logout } from "@/lib/api-client"
import type { SessionUser, StudentDashboardData, StudentRecord } from "@/lib/api-client"

export default function ParentDashboard() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [children, setChildren] = useState<StudentRecord[]>([])
  const [selectedChild, setSelectedChild] = useState("")
  const [childDetails, setChildDetails] = useState<StudentDashboardData | null>(null)
  const [loadingChildren, setLoadingChildren] = useState(true)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const loadChildren = async () => {
      try {
        const response = await apiClient.getStudents()
        setChildren(response.data)
        setSelectedChild(response.data[0]?.id ?? "")
      } catch (error) {
        setError(error instanceof Error ? error.message : "Failed to load children")
      } finally {
        setLoadingChildren(false)
      }
    }
    const currentUser = getStoredUser()
    if (!currentUser || currentUser.role !== "PARENT") {
      logout()
      return
    }
    setUser(currentUser)
    void loadChildren()
  }, [])

  useEffect(() => {
    if (!selectedChild) return
    let cancelled = false
    setError("")
    setChildDetails(null)
    setLoadingDetails(true)
    apiClient.getStudentData(selectedChild)
      .then((result) => {
        if (!cancelled) setChildDetails(result.data)
      })
      .catch((error: unknown) => {
        if (!cancelled) setError(error instanceof Error ? error.message : "Failed to load child details")
      })
      .finally(() => {
        if (!cancelled) setLoadingDetails(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedChild])

  if (!user || loadingChildren) return <div className="p-8 text-center">Loading...</div>
  if (children.length === 0) {
    return (
      <div className="p-8 text-center">
        {error ? <p role="alert" className="mb-4 text-red-700">{error}</p> : <p>No children are linked to this account yet.</p>}
        <Button variant="outline" onClick={logout}>Logout</Button>
      </div>
    )
  }

  const currentChild = children.find((child) => child.id === selectedChild) ?? children[0]
  const nextLevelXP = childDetails?.nextLevelXP ?? currentChild.level * 1500
  const recentActivities = childDetails?.xpTransactions ?? []
  const rank = childDetails?.rank

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Parent Dashboard</h1>
              <p className="text-gray-600">Track your children's progress</p>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant="secondary">Parent</Badge>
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
        {/* Child Selector */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Select Child</CardTitle>
            <CardDescription>Choose which child's progress you'd like to view</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedChild} onValueChange={setSelectedChild}>
              <SelectTrigger className="max-w-xs">
                <SelectValue placeholder="Select a child" />
              </SelectTrigger>
              <SelectContent>
                {children.map((child) => (
                  <SelectItem key={child.id} value={child.id}>
                    {child.user.name} - Level {child.level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {loadingDetails && <p className="mt-3 text-sm text-gray-600">Loading child progress...</p>}
          </CardContent>
        </Card>

        {/* Child Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Current Level</p>
                  <p className="text-3xl font-bold">{currentChild.level}</p>
                </div>
                <Star className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total XP</p>
                  <p className="text-3xl font-bold">{currentChild.xp}</p>
                </div>
                <Award className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Rank among linked children</p>
                  <p className="text-3xl font-bold">{rank ? `#${rank}` : "—"}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Attendance</p>
                  <p className="text-3xl font-bold">{currentChild.attendance}%</p>
                </div>
                <Calendar className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Level Progress */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>{currentChild.user.name}'s Level Progress</CardTitle>
            <CardDescription>
              {Math.max(0, nextLevelXP - currentChild.xp)} XP needed to reach Level {currentChild.level + 1}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Level {currentChild.level}</span>
                <span>Level {currentChild.level + 1}</span>
              </div>
              <Progress value={Math.min(100, (currentChild.xp / nextLevelXP) * 100)} className="h-3" />
              <p className="text-center text-sm text-gray-600">
                {currentChild.xp} / {nextLevelXP} XP
              </p>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="activities">Activities</TabsTrigger>
            <TabsTrigger value="goals">Goals</TabsTrigger>
            <TabsTrigger value="subjects">Subjects</TabsTrigger>
            <TabsTrigger value="communication">Communication</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Achievements</CardTitle>
                  <CardDescription>Latest activities and XP earned</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentActivities.length === 0 ? (
                      <p className="text-sm text-gray-600">No XP activity recorded yet.</p>
                    ) : recentActivities.map((activity) => (
                      <div key={activity.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-sm">{activity.note || activity.category}</p>
                          <p className="text-xs text-gray-600">{new Date(activity.createdAt).toLocaleDateString()}</p>
                        </div>
                        <Badge variant="secondary">+{activity.amount} XP</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Badge Collection</CardTitle>
                  <CardDescription>{currentChild.badges.length} badges earned</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    {currentChild.badges.length === 0 ? (
                      <p className="col-span-2 text-center text-gray-600">No badges earned yet.</p>
                    ) : currentChild.badges.map((badge) => (
                      <div key={badge.id} className="text-center p-3 border rounded-lg">
                        <span className="mb-2 block text-3xl">{badge.icon || "🏆"}</span>
                        <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          {badge.name}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="activities">
            <Card>
              <CardHeader>
                <CardTitle>Activity History</CardTitle>
                <CardDescription>Detailed view of {currentChild.user.name}'s activities</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentActivities.length === 0 ? (
                    <p className="text-gray-600">No XP activity recorded yet.</p>
                  ) : recentActivities.map((activity) => (
                    <div key={activity.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">{activity.note || activity.category}</h3>
                        <Badge variant="outline">+{activity.amount} XP</Badge>
                      </div>
                      <p className="text-sm text-gray-600">Date: {new Date(activity.createdAt).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="goals">
            <Card>
              <CardHeader>
                <CardTitle>Personal Goals</CardTitle>
                <CardDescription>Track {currentChild.user.name}'s progress towards their goals</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {currentChild.goals.length === 0 ? (
                    <p className="text-gray-600">No goals have been set yet.</p>
                  ) : currentChild.goals.map((goal) => (
                    <div key={goal.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">{goal.title}</h3>
                        <Badge variant="outline">
                          <Target className="h-3 w-3 mr-1" />
                          {goal.deadline}
                        </Badge>
                      </div>
                      <div>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm font-medium">Progress</span>
                          <span className="text-sm text-gray-600">{goal.progress}%</span>
                        </div>
                        <Progress value={goal.progress} className="h-2" />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subjects">
            <Card>
              <CardHeader>
                <CardTitle>Subject Performance</CardTitle>
                <CardDescription>Academic performance across different subjects</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-gray-600">Subject performance is not recorded yet.</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="communication">
            <Card>
              <CardHeader>
                <CardTitle>Teacher Communications</CardTitle>
                <CardDescription>Messages and notes from teachers</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-gray-600">No teacher communications are available yet.</p>

                  <Button className="w-full bg-transparent" variant="outline" disabled>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Messaging is unavailable
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
