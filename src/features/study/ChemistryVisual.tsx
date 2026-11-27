import { useId, useState } from 'react'
import { ChemistryCalculationVisual } from './ChemistryCalculationVisual'

const flows: Record<string, [string, string, string, string]> = {
  systems: ['Open', 'Matter + energy', 'Closed', 'Energy only'],
  energy: ['Heat in: q > 0', 'System: ΔU', 'Work on: w > 0', 'ΔU = q + w'],
  hess: ['Reactants', 'Common reference', 'Products', 'ΔH: endpoints only'],
  water: ['Raw water', 'Remove particles', 'Remove target solutes', 'Disinfect as needed'],
  hardness: ['Ca / Mg salt', 'mmol per litre', '× 56 mg/mmol', 'mg CaO per litre'],
  refining: ['Crude oil', 'Separate fractions', 'Convert / treat', 'Blend products'],
  coal: ['Moisture', 'Volatile matter', 'Ash', 'Fixed carbon'],
  gasification: ['Coal + oxidant', 'Partial oxidation', 'Steam reaction', 'CO + H2 rich gas'],
  reactor: ['Reactor heat', 'Steam', 'Turbine', 'Generator'],
  flow: ['Density ρ', 'Area A', 'Velocity v', 'Mass flow = ρAv'],
  materials: ['Metals', 'Ceramics', 'Polymers', 'Composites'],
  bond: ['Substrate', 'Adhesion: interface', 'Cohesion: adhesive', 'Substrate'],
  pack: ['Series: add V', 'Parallel: add Ah', 'Energy ≈ V × Ah', 'BMS: monitor limits'],
  heating: ['HHV', 'Condensation heat', 'LHV', 'HHV > LHV'],
  viscosity: ['Cold oil', 'Higher viscosity', 'Warm oil', 'Lower viscosity'],
}

function lines(label: string) {
  const result: string[] = ['']
  for (const word of label.split(' ')) {
    const last = result.length - 1
    if (result[last] && (result[last] + ' ' + word).length > 17) result.push(word)
    else result[last] += (result[last] ? ' ' : '') + word
  }
  return result
}

export function ChemistryVisual({
  kind,
  interactive = false,
}: {
  kind: string
  interactive?: boolean
}) {
  const marker = useId().replaceAll(':', '')
  const [halves, setHalves] = useState(2)
  const [catalyst, setCatalyst] = useState(true)
  const [bpr, setBpr] = useState(5)
  if (['gas-pressure', 'boiler', 'excess-air', 'equilibrium', 'pipe', 'coal-wash'].includes(kind))
    return <ChemistryCalculationVisual kind={kind} />
  const title =
    kind === 'cell'
      ? 'Zinc–copper galvanic cell'
      : kind === 'activation'
        ? 'Reaction energy pathways'
        : kind === 'decay'
          ? 'Remaining fraction over half-lives'
          : kind === 'turbofan'
            ? 'Core and bypass airflow'
            : kind === 'atom'
              ? 'Nucleus and electron shell'
              : kind === 'phases'
                ? 'Particles and phases'
                : kind === 'combustion'
                  ? 'Count atoms across a combustion reaction'
                  : kind === 'corrosion'
                    ? 'Metal dissolution and cathodic reduction'
                    : 'Connect the concepts'
  const arrow = (x1: number, y1: number, x2: number, y2: number, color = '#16736a') => (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={color}
      strokeWidth="3"
      markerEnd={`url(#${marker})`}
    />
  )
  return (
    <figure className="chem-visual">
      <svg viewBox="0 0 680 250" role="img" aria-label={title}>
        <title>{title}</title>
        <defs>
          <marker id={marker} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6" fill="#16736a" />
          </marker>
        </defs>
        <rect width="680" height="250" rx="18" fill="#eef6f2" />
        {kind === 'activation' ? (
          <>
            {arrow(65, 210, 625, 210)}
            {arrow(65, 210, 65, 30)}
            <text x="80" y="28">
              Energy
            </text>
            <text x="450" y="237">
              Reaction progress
            </text>
            <path
              d="M90 130 L155 130 C250 -10 310 -10 420 175 L585 175"
              fill="none"
              stroke="#b45b3c"
              strokeWidth="4"
            />
            {(catalyst || !interactive) && (
              <path
                d="M90 130 L155 130 C250 55 310 55 420 175 L585 175"
                fill="none"
                stroke="#16736a"
                strokeWidth="4"
                strokeDasharray="8 5"
              />
            )}
            <text x="95" y="116">
              Reactants
            </text>
            <text x="475" y="197">
              Products
            </text>
            <text x="350" y="47">
              Solid: uncatalysed
            </text>
            <text x="350" y="72">
              Dashed: catalysed
            </text>
          </>
        ) : kind === 'decay' ? (
          <>
            {arrow(55, 205, 630, 205)}
            {arrow(55, 205, 55, 30)}
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <g key={n}>
                <rect
                  x={85 + n * 90}
                  y={200 - 150 * 2 ** -n}
                  width="52"
                  height={150 * 2 ** -n}
                  fill={n === halves ? '#b45b3c' : '#16736a'}
                />
                <text x={110 + n * 90} y={188 - 150 * 2 ** -n} textAnchor="middle">
                  {100 * 2 ** -n}%
                </text>
                <text x={110 + n * 90} y="225" textAnchor="middle">
                  {n}
                </text>
              </g>
            ))}
            <text x="430" y="245">
              Number of half-lives
            </text>
          </>
        ) : kind === 'cell' || kind === 'corrosion' ? (
          <>
            <path
              d="M90 110 V210 H275 V110 M405 110 V210 H590 V110"
              fill="#d5e9ef"
              stroke="#50717c"
              strokeWidth="3"
            />
            <rect x="130" y="75" width="35" height="115" fill="#9ba6ad" />
            <rect x="490" y="75" width="35" height="115" fill="#c18259" />
            <path d="M148 75 V40 H508 V75" fill="none" stroke="#435c64" strokeWidth="3" />
            {arrow(270, 40, 410, 40)}
            <text x="265" y="28">
              Electrons in wire
            </text>
            <path d="M230 155 V95 H450 V155" fill="none" stroke="#afcbbc" strokeWidth="14" />
            <text x="280" y="85">
              Ionic connection
            </text>
            <text x="105" y="235">
              {kind === 'cell' ? 'Zn / Zn2+' : 'Anodic dissolution'}
            </text>
            <text x="410" y="235">
              {kind === 'cell' ? 'Cu / Cu2+' : 'Cathodic reduction'}
            </text>
            <text x="307" y="185">
              Electrolyte
            </text>
          </>
        ) : kind === 'turbofan' ? (
          <>
            <path
              d="M70 125 H170 L235 60 H590 M170 125 L235 190 H590"
              fill="none"
              stroke="#6eaaa8"
              strokeWidth="16"
            />
            {arrow(70, 125, 165, 125)}
            {arrow(500, 60, 600, 60)}
            {arrow(500, 190, 600, 190)}
            <text x="65" y="100">
              Total air
            </text>
            <text x="255" y="40">
              Bypass: {bpr} flow units
            </text>
            <text x="245" y="170">
              Core: 1 flow unit
            </text>
            <text x="280" y="220">
              Compressor → combustor → turbine
            </text>
            <text x="80" y="245">
              BPR = bypass / core
            </text>
          </>
        ) : kind === 'atom' ? (
          <>
            <ellipse
              cx="225"
              cy="130"
              rx="140"
              ry="85"
              fill="none"
              stroke="#7e9da7"
              strokeWidth="2"
            />
            <circle cx="225" cy="130" r="44" fill="#c17d58" />
            <text x="225" y="125" textAnchor="middle" fill="white">
              Protons
            </text>
            <text x="225" y="147" textAnchor="middle" fill="white">
              Neutrons
            </text>
            {[90, 210, 330].map((angle) => (
              <circle
                key={angle}
                cx={225 + 140 * Math.cos((angle * Math.PI) / 180)}
                cy={130 + 85 * Math.sin((angle * Math.PI) / 180)}
                r="8"
                fill="#16736a"
              />
            ))}
            <text x="430" y="90">
              Z = protons
            </text>
            <text x="430" y="125">
              A = protons + neutrons
            </text>
            <text x="430" y="160">
              Ion: electrons change
            </text>
            <text x="82" y="235">
              Schematic only; dots are not a specific atom’s electron count.
            </text>
          </>
        ) : kind === 'phases' ? (
          <>
            {[0, 1, 2].map((phase) => (
              <g key={phase}>
                <rect x={40 + phase * 215} y="40" width="175" height="150" rx="12" fill="#dae9e2" />
                {Array.from({ length: 9 }, (_, i) => (
                  <circle
                    key={i}
                    cx={65 + phase * 215 + (i % 3) * 50 + (phase === 1 ? (i % 2) * 7 : 0)}
                    cy={
                      phase === 0
                        ? 105 + Math.floor(i / 3) * 24
                        : phase === 1
                          ? 105 + Math.floor(i / 3) * 22 + (i % 2) * 6
                          : 65 + Math.floor(i / 3) * 49
                    }
                    r="7"
                    fill="#16736a"
                  />
                ))}
                <text x={125 + phase * 215} y="220" textAnchor="middle">
                  {['Solid', 'Liquid', 'Gas'][phase]}
                </text>
              </g>
            ))}
          </>
        ) : kind === 'combustion' ? (
          <>
            <text x="340" y="75" textAnchor="middle" fontSize="25">
              CH4 + 2 O2 → CO2 + 2 H2O
            </text>
            {['C: 1 → 1', 'H: 4 → 4', 'O: 4 → 4'].map((t, i) => (
              <g key={t}>
                <rect x={45 + i * 215} y="115" width="180" height="70" rx="12" fill="#d9e9df" />
                <text x={135 + i * 215} y="158" textAnchor="middle" fontSize="23">
                  {t}
                </text>
              </g>
            ))}
            <text x="340" y="225" textAnchor="middle">
              Atoms are conserved. Coefficients change; molecular formulas do not.
            </text>
          </>
        ) : (
          <>
            {(flows[kind] ?? flows.materials).map((text, i) => (
              <g key={`${i}-${text}`}>
                <rect
                  x={25 + i * 165}
                  y={i % 2 ? 118 : 60}
                  width="145"
                  height="62"
                  rx="12"
                  fill={i === 3 ? '#cce3d5' : 'white'}
                  stroke="#aac5b9"
                />
                <text
                  x={97.5 + i * 165}
                  y={(i % 2 ? 154 : 96) - (lines(text).length - 1) * 9}
                  textAnchor="middle"
                  fontSize="15"
                >
                  {lines(text).map((line, n) => (
                    <tspan key={n} x={97.5 + i * 165} dy={n ? 18 : 0}>
                      {line}
                    </tspan>
                  ))}
                </text>
                {['water', 'hardness', 'refining', 'reactor'].includes(kind) &&
                  i < 3 &&
                  arrow(175 + i * 165, i % 2 ? 143 : 96, 185 + i * 165, i % 2 ? 96 : 143)}
              </g>
            ))}
          </>
        )}
      </svg>
      <figcaption>{title} · schematic</figcaption>
      {interactive && kind === 'activation' && (
        <label className="chem-toggle">
          <input
            type="checkbox"
            checked={catalyst}
            onChange={(e) => setCatalyst(e.target.checked)}
          />
          Show the catalyst pathway. Compare the endpoints.
        </label>
      )}
      {interactive && kind === 'decay' && (
        <label>
          Explore half-lives: {halves} → {100 * 2 ** -halves}% remains
          <input
            aria-label="Number of half-lives"
            type="range"
            min="0"
            max="5"
            step="1"
            value={halves}
            onChange={(e) => setHalves(Number(e.target.value))}
          />
        </label>
      )}
      {interactive && kind === 'turbofan' && (
        <label>
          Bypass ratio: {bpr}; core fraction: {(100 / (1 + bpr)).toFixed(1)}%
          <input
            aria-label="Bypass ratio"
            type="range"
            min="1"
            max="12"
            step="1"
            value={bpr}
            onChange={(e) => setBpr(Number(e.target.value))}
          />
        </label>
      )}
    </figure>
  )
}
