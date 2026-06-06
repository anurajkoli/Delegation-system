'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Task, Person, Skill } from '@/lib/types'

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'tasks' | 'team' | 'completed'>('tasks')
  const [showForm, setShowForm] = useState(false)
  const [profile, setProfile] = useState<{ name: string; role: string } | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [urgency, setUrgency] = useState('medium')
  const [estimatedHours, setEstimatedHours] = useState('')
  const [selectedSkills, setSelectedSkills] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [recommendations, setRecommendations] = useState<any[]>([])

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { window.location.href = '/login'; return }

      const { data: profileData } = await supabase
        .from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(profileData)

      const [tasksRes, peopleRes, skillsRes] = await Promise.all([
        fetch('/api/tasks').then(r => r.json()),
        fetch('/api/people').then(r => r.json()),
        fetch('/api/skills').then(r => r.json()),
      ])
      setTasks(tasksRes)
      setPeople(peopleRes)
      setSkills(skillsRes)
      setLoading(false)
    }
    init()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  const toggleSkill = (skillId: string) => {
    setSelectedSkills(prev =>
      prev.includes(skillId) ? prev.filter(id => id !== skillId) : [...prev, skillId]
    )
  }

  const handleCreateTask = async () => {
    if (!title.trim()) return
    setSubmitting(true)
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description, urgency,
        estimated_hours: estimatedHours ? parseInt(estimatedHours) : null,
        skill_ids: selectedSkills }),
    })
    const newTask = await res.json()
    const recRes = await fetch('/api/delegate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: newTask.id }),
    })
    const recData = await recRes.json()
    setRecommendations(recData.recommendations || [])
    setTasks(prev => [newTask, ...prev])
    setShowForm(false)
    setTitle(''); setDescription(''); setUrgency('medium')
    setEstimatedHours(''); setSelectedSkills([])
    setSubmitting(false)
    setActiveTab('tasks')
  }

  const handleAssignTask = async (taskId: string, personId: string) => {
    await fetch(`/api/tasks/${taskId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ person_id: personId }),
    })
    const updatedTasks = await fetch('/api/tasks').then(r => r.json())
    setTasks(updatedTasks)
    setRecommendations([])
  }

  const handleClaimTask = async (taskId: string) => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return
    const { data: profileData } = await supabase
      .from('profiles').select('person_id').eq('id', session.user.id).single()
    if (!profileData?.person_id) {
      alert('Your account is not linked to a team member yet.')
      return
    }
    await fetch(`/api/tasks/${taskId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ person_id: profileData.person_id }),
    })
    const updatedTasks = await fetch('/api/tasks').then(r => r.json())
    setTasks(updatedTasks)
  }

  const handleCompleteTask = async (taskId: string) => {
    await fetch(`/api/tasks/${taskId}/complete`, { method: 'POST' })
    const updatedTasks = await fetch('/api/tasks').then(r => r.json())
    setTasks(updatedTasks)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Loading...</p>
    </div>
  )

  const isManager = profile?.role === 'manager'
  const activeTasks = tasks.filter(t => t.status !== 'completed')
  const completedTasks = tasks.filter(t => t.status === 'completed')

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Smart Delegation</h1>
            <p className="text-gray-500 mt-1">
              {isManager ? ' Manager Dashboard' : ' Employee Dashboard'} · {profile?.name ?? '...'}
            </p>
          </div>
          <div className="flex gap-2">
            {isManager && (
              <button onClick={() => setShowForm(!showForm)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors">
                {showForm ? 'Cancel' : '+ New Task'}
              </button>
            )}
            <button onClick={handleLogout}
              className="bg-gray-100 text-gray-600 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 transition-colors">
              Logout
            </button>
          </div>
        </div>

        {/* Create Task Form */}
        {isManager && showForm && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Create New Task</h2>
            <div className="grid gap-4">
              <input className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Task title *" value={title} onChange={e => setTitle(e.target.value)} />
              <textarea className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Description (optional)" rows={2} value={description} onChange={e => setDescription(e.target.value)} />
              <div className="flex gap-3">
                <select className="border border-gray-200 rounded-lg px-3 py-2 text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={urgency} onChange={e => setUrgency(e.target.value)}>
                  <option value="low">Low urgency</option>
                  <option value="medium">Medium urgency</option>
                  <option value="high">High urgency</option>
                  <option value="urgent">Urgent</option>
                </select>
                <input className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-32 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Est. hours" type="number" value={estimatedHours} onChange={e => setEstimatedHours(e.target.value)} />
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-2">Required skills:</p>
                <div className="flex flex-wrap gap-2">
                  {skills.map(skill => (
                    <button key={skill.id} onClick={() => toggleSkill(skill.id)}
                      className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                        selectedSkills.includes(skill.id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>
                      {skill.name}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={handleCreateTask} disabled={submitting || !title.trim()}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors">
                {submitting ? 'Creating & analyzing...' : 'Create Task + Get Recommendations'}
              </button>
            </div>
          </div>
        )}

        {/* Recommendations */}
        {isManager && recommendations.length > 0 && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 mb-6">
            <h2 className="text-lg font-semibold text-blue-900 mb-3">🎯 Delegation Recommendations</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {recommendations.map((rec, i) => (
                <div key={rec.person.id} className="bg-white rounded-lg p-4 border border-blue-100">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-blue-600">#{i + 1}</span>
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">
                      {rec.person.avatar_initials}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{rec.person.name}</p>
                      <p className="text-xs text-gray-500">{rec.person.role}</p>
                    </div>
                  </div>
                  <div className="text-xs text-blue-700 font-semibold mb-1">Score: {rec.score}/100</div>
                  <p className="text-xs text-gray-500 mb-3">{rec.reason}</p>
                  <button onClick={() => handleAssignTask(tasks[0].id, rec.person.id)}
                    className="w-full text-xs bg-blue-600 text-white py-1.5 rounded-lg hover:bg-blue-700 transition-colors">
                    Assign to {rec.person.name.split(' ')[0]}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button onClick={() => setActiveTab('tasks')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'tasks' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>
            Tasks ({activeTasks.length})
          </button>
          <button onClick={() => setActiveTab('completed')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'completed' ? 'bg-green-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>
            Completed ({completedTasks.length})
          </button>
          {isManager && (
            <button onClick={() => setActiveTab('team')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'team' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>
              Team ({people.length})
            </button>
          )}
        </div>

        {/* Active Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="grid gap-4">
            {activeTasks.length === 0 ? (
              <div className="bg-white rounded-xl p-12 text-center border border-dashed border-gray-300">
                <p className="text-gray-400 text-lg">No active tasks</p>
                <p className="text-gray-400 text-sm mt-1">
                  {isManager ? 'Click "+ New Task" to create one' : 'No tasks available to claim yet'}
                </p>
              </div>
            ) : (
              activeTasks.map(task => (
                <div key={task.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{task.title}</h3>
                      {task.description && <p className="text-gray-500 text-sm mt-1">{task.description}</p>}
                      <div className="flex gap-3 mt-2 text-xs text-gray-400">
                        {task.estimated_hours && <span>⏱ {task.estimated_hours}h estimated</span>}
                        {task.deadline && <span> Due {new Date(task.deadline).toLocaleDateString()}</span>}
                      </div>
                      {task.skills && task.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {task.skills.map((ts: any) => (
                            <span key={ts.skill?.id} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                              {ts.skill?.name}
                            </span>
                          ))}
                        </div>
                      )}
                      {task.assignee ? (
                        <p className="text-blue-600 text-xs mt-2 font-medium">👤 Assigned to {task.assignee.name}</p>
                      ) : (
                        <p className="text-gray-400 text-xs mt-2">Unassigned</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2 ml-4">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                        task.urgency === 'urgent' ? 'bg-red-100 text-red-700' :
                        task.urgency === 'high' ? 'bg-orange-100 text-orange-700' :
                        task.urgency === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-green-100 text-green-700'}`}>
                        {task.urgency}
                      </span>
                      {!isManager && !task.assigned_to && (
                        <button onClick={() => handleClaimTask(task.id)}
                          className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">
                          Claim Task
                        </button>
                      )}
                      {task.assigned_to && (
                        <button onClick={() => handleCompleteTask(task.id)}
                          className="text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 transition-colors">
                          ✓ Mark Complete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Completed Tasks Tab */}
        {activeTab === 'completed' && (
          <div className="grid gap-4">
            {completedTasks.length === 0 ? (
              <div className="bg-white rounded-xl p-12 text-center border border-dashed border-gray-300">
                <p className="text-gray-400 text-lg">No completed tasks yet</p>
                <p className="text-gray-400 text-sm mt-1">Completed tasks will appear here</p>
              </div>
            ) : (
              completedTasks.map(task => (
                <div key={task.id} className="bg-white rounded-xl p-5 shadow-sm border border-green-100">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold line-through text-gray-400">{task.title}</h3>
                      {task.description && <p className="text-gray-400 text-sm mt-1">{task.description}</p>}
                      {task.estimated_hours && <p className="text-xs text-gray-400 mt-1">⏱ {task.estimated_hours}h</p>}
                      {task.assignee && (
                        <p className="text-green-600 text-xs mt-2 font-medium">🎉 Completed by {task.assignee.name}</p>
                      )}
                    </div>
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-100 text-green-700">
                      completed
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Team Tab */}
        {isManager && activeTab === 'team' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {people.map(person => (
              <div key={person.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm bg-blue-500">
                    {person.avatar_initials}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{person.name}</p>
                    <p className="text-sm text-gray-500">{person.role}</p>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Capacity</span><span>{person.capacity_percent}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className={`h-2 rounded-full ${person.capacity_percent > 80 ? 'bg-red-400' : person.capacity_percent > 60 ? 'bg-yellow-400' : 'bg-green-400'}`}
                      style={{ width: `${person.capacity_percent}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </main>
  )
}