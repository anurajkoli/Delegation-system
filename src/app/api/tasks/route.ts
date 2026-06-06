import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function GET() {
  const { data, error } = await supabase
    .from('tasks')
    .select(`
      *,
      skills:task_skills(
        *,
        skill:skills(*)
      ),
      assignee:people(*)
    `)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function POST(request: Request) {
  const body = await request.json()
  const { title, description, urgency, estimated_hours, deadline, skill_ids } = body

  const { data: task, error } = await supabase
    .from('tasks')
    .insert({ title, description, urgency, estimated_hours, deadline })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (skill_ids && skill_ids.length > 0) {
    const taskSkills = skill_ids.map((skill_id: string) => ({
      task_id: task.id,
      skill_id,
    }))
    await supabase.from('task_skills').insert(taskSkills)
  }

  return NextResponse.json(task, { status: 201 })
}