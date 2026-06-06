export type Skill = {
  id: string
  name: string
  category: string
}

export type Person = {
  id: string
  name: string
  role: string
  email: string | null
  avatar_initials: string
  avatar_color: string
  capacity_percent: number
  is_available: boolean
  skills?: PersonSkill[]
}

export type PersonSkill = {
  id: string
  person_id: string
  skill_id: string
  proficiency: number
  skill?: Skill
}

export type Task = {
  id: string
  title: string
  description: string | null
  urgency: 'low' | 'medium' | 'high' | 'urgent'
  status: 'unassigned' | 'pending' | 'in_progress' | 'completed' | 'overdue'
  estimated_hours: number | null
  deadline: string | null
  assigned_to: string | null
  created_at: string
  skills?: Skill[]
  assignee?: Person
}

export type DelegationEvent = {
  id: string
  task_id: string
  recommended_person_id: string | null
  actual_assignee_id: string | null
  match_score: number | null
  reason_given: string | null
  was_overridden: boolean
  delegated_at: string
}