import { useId } from 'react'
import type { Exercise, StudyChart, StudyVisual } from './types'

import { plotNumber } from './plot-number'

const short = (n: number) => Number(n.toPrecision(4)).toString()

export function MechanicsVisual({
  exercise,
  answers,
  solution = false,
}: {
  exercise: Exercise
  answers: Record<string, string>
  solution?: boolean
}) {
  const visual = exercise.visual
  if (!visual) return null
  const value = (id: string) =>
    plotNumber(answers[id], exercise.fields.find((f) => f.id === id)?.unit ?? '')
  return (
    <aside
      className="mechanics-visual"
      aria-label={solution ? 'Solution diagrams' : 'Interactive diagrams'}
    >
      <div className="mechanics-visual-heading">
        <span className="study-kicker">{solution ? 'WORKED DIAGRAMS' : 'VISUAL WORKBENCH'}</span>
        <h3>{visual.title}</h3>
        <p>{solution ? 'These diagrams use the evaluated answer key.' : visual.caption}</p>
      </div>
      {visual.samples.length > 0 && (
        <div className="mechanics-samples" aria-label="Measurement data">
          {visual.samples.map((sample, index) => (
            <span key={index}>{sample}</span>
          ))}
        </div>
      )}
      {visual.kind === 'beam' && <Beam visual={visual} />}
      {visual.kind.startsWith('spring-') && <Springs visual={visual} />}
      {visual.charts.map((chart) => (
        <AnswerChart key={chart.title} chart={chart} value={value} solution={solution} />
      ))}
      {!solution && visual.charts.some((c) => c.points.some((p) => p.field || p.xField)) && (
        <p className="study-caption">
          Enter your answers to build the diagrams. A preview is not a correctness check. Missing or
          invalid values leave gaps.
        </p>
      )}
    </aside>
  )
}

function Beam({ visual }: { visual: StudyVisual }) {
  const arrow = useId()
  const v = visual.values
  const x = (position: number) => 70 + (position / v.span) * 400
  const inclined = v.force !== undefined
  const loads = inclined
    ? [{ position: v.p1, label: `F = ${short(v.force)} N · ${short(v.angle)}°`, inclined: true }]
    : [
        { position: v.p1, label: `F1 = ${v.f1} N`, inclined: false },
        ...(v.p2 !== undefined
          ? [{ position: v.p2, label: `F2 = ${v.f2} N`, inclined: false }]
          : []),
      ]
  return (
    <svg
      className="mechanics-schematic"
      viewBox="0 0 550 225"
      role="img"
      aria-label={`Beam of span ${v.span} m with pin A and roller B. ${loads.map((l) => `${l.label} at ${l.position} m`).join('. ')}`}
    >
      <defs>
        <marker
          id={arrow}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0L10 5L0 10Z" fill="currentColor" />
        </marker>
      </defs>
      <line x1="70" y1="115" x2="470" y2="115" stroke="#294e48" strokeWidth="7" />
      <path
        d="M70 120l-14 24h28Z M470 120l-14 24h28Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="463" cy="150" r="4" fill="none" stroke="currentColor" />
      <circle cx="477" cy="150" r="4" fill="none" stroke="currentColor" />
      <text x="60" y="174">
        A · pin
      </text>
      <text x="430" y="174">
        B · roller
      </text>
      {loads.map((load, i) => (
        <g key={i}>
          <line
            x1={x(load.position) - (load.inclined ? 60 * Math.cos((v.angle * Math.PI) / 180) : 0)}
            y1={load.inclined ? 108 - 60 * Math.sin((v.angle * Math.PI) / 180) : 55}
            x2={x(load.position)}
            y2="108"
            stroke="#a5432b"
            strokeWidth="2.5"
            markerEnd={`url(#${arrow})`}
          />
          <text x={x(load.position)} y={i % 2 ? 35 : 20} textAnchor="middle">
            {load.label}
          </text>
          <text x={x(load.position)} y="195" textAnchor="middle">
            x = {load.position} m
          </text>
        </g>
      ))}
      {!inclined && v.fx > 0 && (
        <g>
          <line
            x1={x(v.p1) - 45}
            y1="100"
            x2={x(v.p1) + 15}
            y2="100"
            stroke="#a5432b"
            strokeWidth="2"
            markerEnd={`url(#${arrow})`}
          />
          <text x={x(v.p1) - 40} y="85">
            {v.fx} N →
          </text>
        </g>
      )}
      <text x="275" y="220" textAnchor="middle">
        Span L = {v.span} m · x measured from A
      </text>
    </svg>
  )
}

function Springs({ visual }: { visual: StudyVisual }) {
  const v = visual.values
  const parallel = visual.kind.endsWith('parallel') || visual.kind.endsWith('mixed')
  const mixed = visual.kind.endsWith('mixed')
  const single = visual.kind.endsWith('single')
  const spring = (x: number, y: number, label: string) => (
    <g key={label}>
      <path
        d={`M${x} ${y}v10l-12 5 24 10 -24 10 24 10 -24 10 12 5v20`}
        fill="none"
        stroke="#28776a"
        strokeWidth="3"
      />
      <text x={x + 25} y={y + 40}>
        {label}
      </text>
    </g>
  )
  const label = (n: number) =>
    v[`k${n}`] === undefined ? `k${n} = ?` : `k${n} = ${v[`k${n}`]} N/m`
  const height = mixed || (!parallel && !single) ? 320 : 220
  return (
    <svg
      className="mechanics-schematic"
      viewBox={`0 0 550 ${height}`}
      role="img"
      aria-label={`${visual.kind.replace('spring-', '')} spring connection under ${v.force} N`}
    >
      <line x1="110" y1="25" x2="400" y2="25" stroke="currentColor" strokeWidth="5" />
      {parallel ? (
        <>
          <line x1="170" y1="25" x2="170" y2="40" stroke="currentColor" />
          <line x1="330" y1="25" x2="330" y2="40" stroke="currentColor" />
          {spring(170, 40, label(1))}
          {spring(330, 40, label(2))}
          <line x1="170" y1="120" x2="330" y2="120" stroke="currentColor" strokeWidth="4" />
          {mixed && (
            <>
              <line x1="250" y1="120" x2="250" y2="150" stroke="currentColor" />
              {spring(250, 150, label(3))}
            </>
          )}
        </>
      ) : (
        <>
          <line x1="250" y1="25" x2="250" y2="40" stroke="currentColor" />
          {spring(250, 40, single ? 'k = ?' : label(1))}
          {!single && (
            <>
              <line x1="250" y1="120" x2="250" y2="150" stroke="currentColor" />
              {spring(250, 150, label(2))}
            </>
          )}
        </>
      )}
      <line
        x1="250"
        y1={height === 320 ? 230 : 120}
        x2="250"
        y2={height - 55}
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d={`M240 ${height - 65}l10 10 10 -10`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <text x="275" y={height - 65}>
        F = {v.force} N
      </text>
      <text x="250" y={height - 20} textAnchor="middle">
        {v.extension === undefined
          ? 'Total extension to calculate'
          : `Total extension = ${short(v.extension * 1000)} mm`}
      </text>
    </svg>
  )
}

function AnswerChart({
  chart,
  value,
  solution,
}: {
  chart: StudyChart
  value: (id: string) => number | null
  solution: boolean
}) {
  const pts = chart.points.map((p) => ({
    ...p,
    px: p.xField ? value(p.xField) : p.x,
    py: p.field ? value(p.field) : p.y,
  }))
  const known = pts.filter((p) => p.px !== null && p.py !== null)
  const xs = pts.flatMap((p) => (p.px === null ? [] : [p.px]))
  const ys = known.map((p) => p.py!)
  const minX = Math.min(...(chart.kind === 'bars' ? xs : [0, ...xs])),
    maxX = Math.max(...xs) > minX ? Math.max(...xs) : minX + 1
  const minY = Math.min(0, ...ys),
    maxY = Math.max(0, ...ys) > minY ? Math.max(0, ...ys) : minY + 1
  const sx = (n: number) => 65 + ((n - minX) / (maxX - minX)) * 405
  const sy = (n: number) => 205 - ((n - minY) / (maxY - minY)) * 155
  const segments = pts.slice(0, -1).map((p, i) => {
    const q = pts[i + 1]
    if (p.px === null || q.px === null || p.py === null || q.px <= p.px) return null
    if (chart.kind === 'bars')
      return (
        <rect
          key={i}
          x={sx(p.px) + 1}
          y={Math.min(sy(p.py), sy(0))}
          width={Math.max(0, sx(q.px) - sx(p.px) - 2)}
          height={Math.abs(sy(p.py) - sy(0))}
          fill={solution ? '#257768' : '#76aca1'}
        >
          <title>{`${p.px}–${q.px}: ${short(p.py)}`}</title>
        </rect>
      )
    if (q.py === null) return null
    let d = `M${sx(p.px)},${sy(p.py)}`
    if (chart.kind === 'step') d += `H${sx(q.px)}V${sy(q.py)}`
    else if (chart.kind === 'curve' && p.slope !== null && q.slope !== null) {
      const dt = (q.px - p.px) / 3
      d += `C${sx(p.px + dt)},${sy(p.py + p.slope * dt)} ${sx(q.px - dt)},${sy(q.py - q.slope * dt)} ${sx(q.px)},${sy(q.py)}`
    } else d += `L${sx(q.px)},${sy(q.py)}`
    return <path key={i} d={d} fill="none" stroke="#257768" strokeWidth="3" />
  })
  return (
    <figure className="mechanics-chart">
      <figcaption>
        <strong>{chart.title}</strong>
        <span>
          {solution
            ? 'Solution'
            : pts.some((p) => p.field || p.xField)
              ? 'Your diagram'
              : 'Given data'}
        </span>
      </figcaption>
      <svg
        viewBox="0 0 550 275"
        role="img"
        aria-label={`${chart.title}. ${chart.xLabel} against ${chart.yLabel}. Numerical coordinates follow below.`}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1="65" x2="470" y1={50 + 155 * f} y2={50 + 155 * f} stroke="#dce6e2" />
            <text x="56" y={54 + 155 * f} textAnchor="end">
              {short(maxY - (maxY - minY) * f)}
            </text>
          </g>
        ))}
        <path d={`M65 35V205H480 M65 ${sy(0)}H480`} fill="none" stroke="#627771" />
        <text x="65" y="21">
          {chart.yLabel}
        </text>
        {segments}
        {known.map((p, i) =>
          chart.kind === 'bars' ? null : (
            <circle key={i} cx={sx(p.px!)} cy={sy(p.py!)} r="4" fill="#205e53">
              <title>{`${short(p.px!)}, ${short(p.py!)}`}</title>
            </circle>
          ),
        )}
        {[...new Set(xs)].map((x) => (
          <text key={x} x={sx(x)} y="226" textAnchor="middle">
            {short(x)}
          </text>
        ))}
        <text x="275" y="255" textAnchor="middle">
          {chart.xLabel}
        </text>
      </svg>
      <details>
        <summary>Diagram values</summary>
        <table>
          <thead>
            <tr>
              <th>{chart.xLabel}</th>
              <th>{chart.yLabel}</th>
            </tr>
          </thead>
          <tbody>
            {pts.map((p, i) => (
              <tr key={i}>
                <td>{p.px === null ? 'Not entered' : short(p.px)}</td>
                <td>{p.py === null ? 'Not entered' : short(p.py)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
