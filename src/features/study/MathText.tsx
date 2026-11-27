import katex from 'katex'
import 'katex/dist/katex.min.css'

/** Only authored TeX is interpreted. React escapes prose; KaTeX cannot trust HTML/URLs. */
export function Formula({ tex, display = false }: { tex: string; display?: boolean }) {
  let html: string | null = null
  try {
    html = katex.renderToString(tex, {
      displayMode: display,
      output: 'htmlAndMathml',
      throwOnError: true,
      trust: false,
      strict: 'error',
      maxExpand: 200,
      maxSize: 20,
      macros: {},
    })
  } catch {
    // Invalid authoring must leave the rest of the lesson usable.
  }
  return html !== null ? (
    <span
      className={display ? 'study-math display' : 'study-math'}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <span className="study-math-fallback" aria-label="Formula in text notation">
      {tex}
    </span>
  )
}

/** Explicit \(...\) delimiters only; do not guess mathematical meaning from ordinary text. */
export function MathText({ children }: { children: string }) {
  return (
    <>
      {children
        .split(/(\\\([\s\S]*?\\\))/g)
        .map((part, i) =>
          part.startsWith('\\(') && part.endsWith('\\)') ? (
            <Formula key={i} tex={part.slice(2, -2)} />
          ) : (
            part
          ),
        )}
    </>
  )
}
