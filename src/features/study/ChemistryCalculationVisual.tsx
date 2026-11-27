import { useId } from 'react'

const titles: Record<string, string> = {
  'gas-pressure': 'A sealed rigid vessel: constant amount and volume',
  boiler: 'Boiler heat balance: heating, evaporation and losses',
  'excess-air': 'Track oxygen and nitrogen through combustion',
  equilibrium: 'ICE table: one reactant becomes two products',
  pipe: 'A rising pipe: acceleration and elevation use pressure energy',
  'coal-wash': 'Two independent balances: total mass and ash',
}

/** Conceptual givens only: no calculated answer is leaked before submission. */
export function ChemistryCalculationVisual({ kind }: { kind: string }) {
  const id = useId().replaceAll(':', '')
  const title = titles[kind]
  const arrow = (x: number, y: number, x2: number, y2: number) => (
    <path
      d={`M${x} ${y} L${x2} ${y2}`}
      stroke="#16736a"
      strokeWidth="3"
      fill="none"
      markerEnd={`url(#${id})`}
    />
  )
  const box = (x: number, y: number, label: string, detail: string, width = 170) => (
    <g>
      <rect x={x} y={y} width={width} height="74" rx="12" fill="white" stroke="#aac5b9" />
      <text x={x + width / 2} y={y + 28} textAnchor="middle" fontWeight="600">
        {label}
      </text>
      <text x={x + width / 2} y={y + 53} textAnchor="middle" fontSize="14">
        {detail}
      </text>
    </g>
  )
  return (
    <figure className="chem-visual">
      <svg viewBox="0 0 680 280" role="img" aria-label={title}>
        <title>{title}</title>
        <defs>
          <marker id={id} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
            <path d="M0 0L6 3L0 6" fill="#16736a" />
          </marker>
        </defs>
        <rect width="680" height="280" rx="18" fill="#eef6f2" />
        {kind === 'gas-pressure' ? (
          <>
            {[90, 430].map((x, i) => (
              <g key={x}>
                <rect
                  x={x}
                  y="60"
                  width="160"
                  height="150"
                  rx="24"
                  fill={i ? '#fce8d8' : '#dceaf1'}
                  stroke="#487b80"
                  strokeWidth="3"
                />
                <text x={x + 80} y="38" textAnchor="middle">
                  {i ? 'After heating' : 'Before heating'}
                </text>
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <circle
                    key={n}
                    cx={x + 32 + (n % 3) * 48}
                    cy={105 + Math.floor(n / 3) * 55}
                    r="7"
                    fill="#387b85"
                  />
                ))}
                <text x={x + 80} y="242" textAnchor="middle">
                  {i ? 'T₂ in kelvin · p₂ = ?' : 'T₁ in kelvin · p₁ absolute'}
                </text>
              </g>
            ))}
            {arrow(275, 130, 405, 130)}
            <text x="340" y="106" textAnchor="middle">
              Heat enters
            </text>
          </>
        ) : kind === 'boiler' ? (
          <>
            {box(25, 95, 'Fuel input', 'mass × heating value')}
            {arrow(200, 132, 245, 132)}
            {box(250, 95, 'Boiler', 'efficiency < 1')}
            {arrow(425, 115, 475, 65)}
            {arrow(425, 152, 475, 212)}
            {box(480, 25, 'Useful heat', 'm c ΔT + m L')}
            {box(480, 175, 'Losses', 'flue gas + surroundings')}
            <text x="245" y="245" textAnchor="middle">
              Input = useful output + losses
            </text>
          </>
        ) : kind === 'pipe' ? (
          <>
            <path
              d="M65 165H230Q275 165 320 95T420 55H615V100H420Q375 100 340 160T230 225H65Z"
              fill="#dceaf1"
              stroke="#487b80"
              strokeWidth="3"
            />
            {arrow(90, 195, 210, 195)}
            {arrow(460, 78, 585, 78)}
            <text x="150" y="145" textAnchor="middle">
              Station 1: p₁, v₁, A₁
            </text>
            <text x="510" y="35" textAnchor="middle">
              Station 2: p₂ = ?, v₂, A₂
            </text>
            <path d="M620 195V115M610 195H630M610 115H630" stroke="#a66a42" strokeWidth="2" />
            <text x="585" y="165" textAnchor="end">
              Elevation rise
            </text>
            <text x="340" y="260" textAnchor="middle">
              Same mass flow · no pump · no friction in this model
            </text>
          </>
        ) : kind === 'equilibrium' ? (
          <>
            <text x="340" y="45" textAnchor="middle" fontSize="22">
              N₂O₄ ⇌ 2 NO₂
            </text>
            {['Stage', 'N₂O₄', 'NO₂'].map((s, i) => (
              <text x={120 + i * 220} y="90" textAnchor="middle" key={s} fontWeight="600">
                {s}
              </text>
            ))}
            {[
              ['Initial', 'c₀', '0'],
              ['Change', '−x', '+2x'],
              ['Equilibrium', 'c₀ − x', '2x'],
            ].map((row, i) => (
              <g key={i}>
                <path d={`M35 ${103 + i * 52}H645`} stroke="#aac5b9" />
                {row.map((s, j) => (
                  <text x={120 + j * 220} y={135 + i * 52} textAnchor="middle" key={j}>
                    {s}
                  </text>
                ))}
              </g>
            ))}
          </>
        ) : kind === 'excess-air' ? (
          <>
            {box(25, 95, 'Air in', 'O₂ + inert N₂')}
            {arrow(200, 132, 245, 132)}
            {box(250, 95, 'Combustion', 'fuel consumes O₂')}
            {arrow(425, 132, 475, 132)}
            {box(480, 95, 'Wet flue gas', 'CO₂ + H₂O + N₂ + O₂')}
            <text x="340" y="55" textAnchor="middle">
              N₂ traces supplied air; residual O₂ traces excess
            </text>
            <text x="340" y="235" textAnchor="middle">
              Use O₂ and N₂ on the same wet or dry basis
            </text>
          </>
        ) : (
          <>
            {box(25, 95, 'Feed F', 'ash fraction aF')}
            {arrow(200, 132, 245, 132)}
            {box(250, 95, 'Wash / separate', 'no other mass streams')}
            {arrow(425, 115, 475, 65)}
            {arrow(425, 152, 475, 212)}
            {box(480, 25, 'Clean coal C', 'ash fraction aC')}
            {box(480, 175, 'Reject R', 'ash fraction aR')}
            <text x="245" y="245" textAnchor="middle">
              Balance coal mass AND ash mass
            </text>
          </>
        )}
      </svg>
      <figcaption>{title} · schematic, not to scale</figcaption>
    </figure>
  )
}
