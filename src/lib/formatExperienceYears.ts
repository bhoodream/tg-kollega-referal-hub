const YEAR_WORD_BY_PLURAL: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'год',
  few: 'года',
  many: 'лет',
}

const yearPluralRules = new Intl.PluralRules('ru')

export const formatExperienceYears = (years: number): string => {
  const word = YEAR_WORD_BY_PLURAL[yearPluralRules.select(years)] ?? 'лет'
  return `${years} ${word}`
}
