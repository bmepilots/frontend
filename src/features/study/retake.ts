import type { Exercise } from './types'

/** Localize presentation only: all submitted choice values remain canonical English. */
export function retakeAnswer(question: Exercise, fieldId: string, value: string, hu: boolean) {
  const field = question.fields.find((f) => f.id === fieldId)
  if (field?.kind === 'numeric' && /^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(value)) {
    return Number(value).toLocaleString(hu ? 'hu-HU' : 'en-GB', {
      maximumSignificantDigits: 7,
      useGrouping: false,
    })
  }
  if (!hu || !field || field.kind !== 'choice') return value
  const index = field.options.indexOf(value)
  return question.hu?.fields.find((f) => f.id === fieldId)?.options[index] ?? value
}

export function retakeDate(value: string | number | undefined, hu: boolean) {
  if (value == null || value === '') return hu ? 'Nincs dátum' : 'Date unavailable'
  let date: string | number = value
  if (typeof date === 'string') {
    date = date.trim().replace(' ', 'T')
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(date) && !/(Z|[+-]\d{2}:?\d{2})$/i.test(date))
      date += 'Z'
  }
  const parsed = new Date(date)
  return Number.isFinite(parsed.getTime())
    ? parsed.toLocaleString(hu ? 'hu-HU' : 'en-GB', { timeZone: 'Europe/Budapest' }) + ' (Budapest)'
    : hu
      ? 'Nincs dátum'
      : 'Date unavailable'
}
