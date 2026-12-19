import type { Exercise } from './types'

type Field = Exercise['fields'][number]

export function StudyField({
  field: f,
  id,
  value,
  onChange,
  disabled,
  hu = false,
  optionLabels,
}: {
  field: Field
  id: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
  hu?: boolean
  optionLabels?: string[]
}) {
  const label =
    f.label + (f.points && f.points > 1 ? ` · ${f.points} ${hu ? 'pont' : 'points'}` : '')
  // Store the original option even when its visible label changes language.
  const display = (value: string) => optionLabels?.[f.options.indexOf(value)] ?? value
  if (f.kind === 'choice' || f.kind === 'multi') {
    const selected = value ? value.split(' | ') : []
    return (
      <fieldset className="study-answer" disabled={disabled}>
        <legend>{label}</legend>
        {f.kind === 'multi' && (
          <p className="study-caption">
            Select all that apply. One point only when the complete set is correct.
          </p>
        )}
        {f.options.map((option, index) => (
          <label className="study-choice" key={option}>
            <input
              type={f.kind === 'multi' ? 'checkbox' : 'radio'}
              name={id}
              value={option}
              checked={f.kind === 'multi' ? selected.includes(option) : value === option}
              onChange={() =>
                onChange(
                  f.kind === 'multi'
                    ? (selected.includes(option)
                        ? selected.filter((s) => s !== option)
                        : [...selected, option]
                      ).join(' | ')
                    : option,
                )
              }
            />
            <span>
              {f.kind === 'choice' && f.options.length === 4 && (
                <b aria-hidden="true">{'ABCD'[index]}. </b>
              )}
              {display(option)}
            </span>
          </label>
        ))}
      </fieldset>
    )
  }
  if (f.kind === 'sequence') {
    const selected = value ? value.split(' > ') : []
    return (
      <fieldset className="study-answer chem-order" disabled={disabled}>
        <legend>{label}</legend>
        <p className="study-caption">
          {hu
            ? 'Válaszd ki a lépéseket sorrendben. A visszavonás az utolsó lépést törli.'
            : 'Choose each step in order. Undo removes the last step.'}
        </p>
        <ol aria-label={hu ? 'A sorrended' : 'Your sequence'}>
          {selected.map((item) => (
            <li key={item}>{display(item)}</li>
          ))}
        </ol>
        <div className="chem-order-options">
          {f.options
            .filter((o) => !selected.includes(o))
            .map((o) => (
              <button
                key={o}
                type="button"
                className="button secondary"
                onClick={() => onChange([...selected, o].join(' > '))}
              >
                {display(o)}
              </button>
            ))}
        </div>
        <button
          type="button"
          className="button secondary"
          disabled={disabled || !selected.length}
          onClick={() => onChange(selected.slice(0, -1).join(' > '))}
        >
          {hu ? 'Utolsó lépés visszavonása' : 'Undo last step'}
        </button>
        <span className="study-caption">
          {selected.length}/{f.options.length} {hu ? 'lépés kiválasztva' : 'steps placed'}
        </span>
      </fieldset>
    )
  }
  return (
    <div className="study-answer">
      <label htmlFor={id}>
        {label}
        {f.kind === 'match' ? (
          <select
            id={id}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">{hu ? 'Válassz egy párt' : 'Choose a match'}</option>
            {f.options.map((o) => (
              <option key={o} value={o}>
                {display(o)}
              </option>
            ))}
          </select>
        ) : (
          <span className="study-input-unit">
            <input
              id={id}
              type="text"
              autoComplete="off"
              maxLength={256}
              disabled={disabled}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={
                f.kind === 'equation'
                  ? 'Enter an equation'
                  : f.kind === 'short'
                    ? 'Type the term from memory'
                    : hu
                      ? 'Add meg az értéket'
                      : 'Enter a value'
              }
            />
            {f.unit && <span>{f.unit === 'ohm' ? 'Ω' : f.unit}</span>}
          </span>
        )}
      </label>
    </div>
  )
}
