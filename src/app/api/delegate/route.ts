import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const { task_id } = await request.json()

  // 1. Fetch the task with its required skills
  const { data: task, error: taskError } = await supabase
    .from('tasks')
    .select('*, skills:task_skills(*, skill:skills(*))')
    .eq('id', task_id)
    .single()

  if (taskError || !task) {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 })
  }

  // 2. Fetch all available people with their skills
  const { data: people, error: peopleError } = await supabase
    .from('people')
    .select('*, skills:person_skills(*, skill:skills(*))')
    .eq('is_available', true)

  if (peopleError || !people) {
    return NextResponse.json({ error: 'Could not fetch people' }, { status: 500 })
  }

  const requiredSkillIds = task.skills.map((ts: any) => ts.skill_id)

  // 3. Score each person
  const scored = people.map((person: any) => {
    let score = 0
    const reasons: string[] = []

    // Skill match (up to 50 points)
    const personSkillIds = person.skills.map((ps: any) => ps.skill_id)
    const matchedSkills = requiredSkillIds.filter((id: string) =>
      personSkillIds.includes(id)
    )
    const skillScore = requiredSkillIds.length > 0
      ? (matchedSkills.length / requiredSkillIds.length) * 50
      : 25
    score += skillScore

    if (matchedSkills.length > 0) {
      const matchedNames = person.skills
        .filter((ps: any) => matchedSkills.includes(ps.skill_id))
        .map((ps: any) => ps.skill?.name)
      reasons.push(`Has required skills: ${matchedNames.join(', ')}`)
    }

    // Capacity (up to 30 points) — lower capacity = more available
    const capacityScore = ((100 - person.capacity_percent) / 100) * 30
    score += capacityScore
    reasons.push(`Current capacity: ${person.capacity_percent}%`)

    // Proficiency bonus (up to 20 points)
    const avgProficiency = person.skills
      .filter((ps: any) => matchedSkills.includes(ps.skill_id))
      .reduce((sum: number, ps: any) => sum + ps.proficiency, 0) /
      (matchedSkills.length || 1)
    const proficiencyScore = (avgProficiency / 5) * 20
    score += proficiencyScore

    if (avgProficiency > 0) {
      reasons.push(`Avg proficiency on matched skills: ${avgProficiency.toFixed(1)}/5`)
    }

    return {
      person,
      score: Math.round(score),
      reason: reasons.join(' · '),
    }
  })

  // 4. Sort by score descending
  scored.sort((a: any, b: any) => b.score - a.score)
  const top3 = scored.slice(0, 3)

  return NextResponse.json({ recommendations: top3 })
}