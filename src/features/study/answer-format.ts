import type { Exercise } from './types'
type Field = Exercise['fields'][number]

export function displayStudyAnswer(field: Field | undefined, value: string) {
  if (!value) return 'No answer'
  if (field?.kind === 'numeric') return String(Number(Number(value).toPrecision(7)))
  if (field?.kind === 'sequence') return value.replaceAll(' > ', ' → ')
  if (field?.kind === 'multi') return value.replaceAll(' | ', '; ')
  return value
}

export function hasStudyAnswer(field: Field, value?: string) {
  if (!value?.trim()) return false
  return field.kind !== 'sequence' || value.split(' > ').length === field.options.length
}
