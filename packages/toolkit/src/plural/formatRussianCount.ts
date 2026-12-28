export type RussianCountForms = {
  readonly one: string
  readonly few: string
  readonly many: string
}

const russianPluralRules = new Intl.PluralRules('ru-RU')

export function formatRussianCount(count: number, forms: RussianCountForms): string {
  const category = russianPluralRules.select(count)
  return category === 'one' ? forms.one : category === 'few' ? forms.few : forms.many
}
