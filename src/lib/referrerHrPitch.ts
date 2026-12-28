export type ReferrerHrPitchInput = {
  candidateDisplayName: string
  headline?: string | null
  roleName?: string | null
  gradeName?: string | null
  skills?: string[]
  experienceYears?: number | null
  opportunityTitle: string
  companyName?: string | null
  message?: string | null
  cvUrl?: string | null
  profileUrl?: string | null
}

export const buildReferrerHrPitch = (input: ReferrerHrPitchInput): string => {
  const skillLine =
    input.skills && input.skills.length > 0 ? input.skills.slice(0, 12).join(', ') : null
  const lines = [
    `Коллеги, рекомендую кандидата на «${input.opportunityTitle}»${
      input.companyName ? ` (${input.companyName})` : ''
    }.`,
    '',
    `Кандидат: ${input.candidateDisplayName}`,
  ]

  if (input.headline?.trim()) {
    lines.push(input.headline.trim())
  }

  const meta = [
    input.roleName,
    input.gradeName,
    input.experienceYears != null ? `опыт ${input.experienceYears} лет` : null,
  ].filter(Boolean)
  if (meta.length > 0) {
    lines.push(meta.join(' · '))
  }

  if (skillLine) {
    lines.push(`Стек: ${skillLine}`)
  }

  if (input.message?.trim()) {
    lines.push('', `От кандидата: ${input.message.trim()}`)
  }

  if (input.cvUrl?.trim()) {
    lines.push('', `CV: ${input.cvUrl.trim()}`)
  }
  if (input.profileUrl?.trim()) {
    lines.push(`Профиль: ${input.profileUrl.trim()}`)
  }

  lines.push('', 'Могу познакомить / зареферить по внутреннему процессу.')
  return lines.join('\n')
}
