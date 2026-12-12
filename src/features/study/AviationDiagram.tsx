import { useId, useState } from 'react'

const descriptions: Record<string, string> = {
  vectors: 'Air velocity plus wind velocity gives ground velocity. Arrows point towards motion.',
  forces:
    'Balanced forces in ideal straight, level, unaccelerated flight. Arrow lengths are schematic.',
  energy: 'Work transfers energy. Power is the rate of that transfer, not the accumulated energy.',
  flow: 'A narrowing streamtube accelerates approximately incompressible flow. Compare along a streamline.',
  angles: 'Pitch, incidence, flight-path angle and angle of attack have different reference lines.',
  lift: 'Illustrative lift-coefficient curve. The critical angle and coefficient depend on the airfoil and conditions.',
  wing: 'Finite-wing downwash tilts the aerodynamic force rearward. The rearward component is induced drag.',
  drag: 'Schematic level-flight drag trends: parasite rises with speed; induced falls; their sum has a minimum.',
  flaps:
    'Schematic clean and flapped lift curves. Trailing-edge flaps can increase CLmax while reducing critical angle.',
  controls: 'The primary control acts about a named axis through the centre of gravity.',
  stability:
    'Positive static stability is an initial restoring tendency. Dynamic stability concerns amplitude over time.',
  turn: 'In a coordinated level turn, the vertical component of lift must still support weight.',
  propeller:
    'Blade-relative airflow combines axial advance and tangential rotation. Blade attack angle is their geometric difference.',
  climb: 'Excess thrust sets climb angle; excess power sets climb rate in steady flight.',
  envelope:
    'Illustrative positive-load envelope, not aircraft limits. Va is not protection against all inputs or gusts.',
  airspeed: 'Airspeed conversions require both aircraft calibration and atmospheric information.',
  compass:
    'East-positive variation and deviation: subtract going from true to compass; add in reverse.',
  mass: 'Fuel consumed reduces current mass. Fuel at take-off belongs to the earlier mass balance.',
  atmosphere:
    'ISA tropospheric temperature is a model reference. Higher actual temperature at fixed pressure means lower density.',
  altimeter:
    'At the same sea-level pressure, warm and cold columns place a given pressure surface at different true heights.',
  wind: 'Northern Hemisphere schematic: pressure-gradient force points into the low; surface wind spirals inward anticlockwise.',
  humidity:
    'Relative humidity is a ratio. The same vapour pressure can give different RH when saturation pressure changes.',
  parcel:
    'Compare parcel and environment at the same height. A warmer parcel tends to rise further.',
  clouds:
    'Cloud structure suggests processes and hazards, but cannot alone quantify their severity.',
  weatherchart:
    'Read weather products in order: valid time, location, level, symbols, and only then inference.',
}

export function AviationDiagram({ kind }: { kind: string }) {
  const [value, setValue] = useState(
    kind === 'turn' ? 30 : kind === 'parcel' ? 2 : kind === 'atmosphere' ? 2000 : 6,
  )
  const uid = useId().replace(/:/g, '')
  const arrow = `url(#${uid})`
  const line = (x1: number, y1: number, x2: number, y2: number, label?: string) => (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} markerEnd={arrow} />
      {label && (
        <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 12}>
          {label}
        </text>
      )}
    </g>
  )
  const box = (x: number, y: number, title: string, sub: string) => (
    <g>
      <rect x={x} y={y} width="154" height="70" rx="3" />
      <text x={x + 77} y={y + 27} textAnchor="middle">
        {title}
      </text>
      <text x={x + 77} y={y + 51} textAnchor="middle" className="av-small">
        {sub}
      </text>
    </g>
  )
  const curve = (fn: (x: number) => number, cls = '') => (
    <polyline
      className={cls}
      points={Array.from({ length: 81 }, (_, i) => `${70 + i * 5.4},${fn(i)}`).join(' ')}
    />
  )
  let graphic
  if (kind === 'vectors')
    graphic = (
      <>
        {line(70, 220, 350, 220, 'Air velocity')}
        {line(350, 220, 440, 100, 'Wind')}
        {line(70, 220, 440, 100, 'Ground velocity')}
        <text x="70" y="260">
          Add vectors head to tail.
        </text>
      </>
    )
  else if (kind === 'climb')
    graphic = (
      <>
        <path d="M100 260 L520 105" className="av-muted-line" />
        {line(290, 190, 470, 124)}
        {line(290, 190, 190, 227)}
        {line(290, 190, 245, 68)}
        {line(290, 190, 290, 320)}
        <text x="435" y="100">
          Thrust T
        </text>
        <text x="135" y="245">
          Drag D
        </text>
        <text x="175" y="55">
          Lift ⟂ flight path
        </text>
        <text x="305" y="300">
          Weight W
        </text>
        <text x="85" y="35">
          Steady climb: L = W cos γ; T − D = W sin γ
        </text>
        <text x="370" y="245">
          Flight-path angle γ
        </text>
      </>
    )
  else if (kind === 'forces')
    graphic = (
      <>
        <path d="M190 160 Q250 130 390 160 L300 173 Z" />
        {line(290, 155, 290, 45, 'Lift')}
        {line(290, 175, 290, 280, 'Weight')}
        {line(370, 160, 520, 160, 'Thrust')}
        {line(200, 160, 70, 160, 'Drag')}
        <text x="75" y="315">
          Level equilibrium: L = W and T = D.
        </text>
      </>
    )
  else if (kind === 'angles') {
    const a = value
    graphic = (
      <>
        <line x1="60" y1="240" x2="540" y2="240" className="av-muted-line" />
        <line
          x1="90"
          y1="240"
          x2="480"
          y2={240 - Math.tan((3 * Math.PI) / 180) * 390}
          className="av-muted-line"
          markerEnd={arrow}
        />
        <line
          x1="90"
          y1="240"
          x2="490"
          y2={240 - Math.tan((a * Math.PI) / 180) * 400}
          className="av-dashed"
          markerEnd={arrow}
        />
        {line(90, 240, 470, 240 - Math.tan(((a + 2) * Math.PI) / 180) * 380)}
        <line x1="350" y1="40" x2="390" y2="40" />
        <text x="400" y="45">
          Chord
        </text>
        <line x1="350" y1="65" x2="390" y2="65" className="av-dashed" />
        <text x="400" y="70">
          Body axis
        </text>
        <line x1="350" y1="90" x2="390" y2="90" className="av-muted-line" />
        <text x="400" y="95">
          Flight path γ = 3°
        </text>
        <text x="75" y="70">
          Incidence i = 2°
        </text>
        <text x="75" y="100">
          α = θ + i − γ = {a - 1}°
        </text>
      </>
    )
  } else if (kind === 'lift' || kind === 'flaps')
    graphic = (
      <>
        {line(70, 270, 530, 270, 'Angle of attack →')}
        {line(70, 270, 70, 35, 'CL')}
        {curve((x) => 270 - (x < 55 ? x * 3.1 : 170.5 - (x - 55) * 2.8))}
        {kind === 'flaps' &&
          curve((x) => 235 - (x < 43 ? x * 4 : 172 - (x - 43) * 3.1), 'av-dashed')}
        <text x="320" y="70">
          {kind === 'flaps' ? 'Flapped: higher maximum' : 'Critical angle'}
        </text>
        <text x="370" y="180">
          Separation
        </text>
      </>
    )
  else if (kind === 'drag')
    graphic = (
      <>
        {line(70, 275, 540, 275, 'Speed →')}
        {line(70, 275, 70, 25, 'Drag')}
        {curve((x) => 265 - 0.024 * x * x, 'av-dashed')}
        {curve((x) => 265 - 9000 / ((x + 7) * (x + 7)), 'av-muted-line')}
        {curve((x) => 265 - 0.024 * x * x - 9000 / ((x + 7) * (x + 7)))}
        <text x="370" y="115">
          Parasite
        </text>
        <text x="105" y="135">
          Induced
        </text>
        <text x="260" y="190">
          Total
        </text>
      </>
    )
  else if (kind === 'turn') {
    const rad = (value * Math.PI) / 180,
      n = 1 / Math.cos(rad)
    graphic = (
      <>
        {line(290, 230, 290 + Math.tan(rad) * 100, 130)}
        <line x1="290" y1="230" x2="290" y2="130" markerEnd={arrow} className="av-muted-line" />
        <text x={300 + Math.tan(rad) * 100} y="115">
          Lift L
        </text>
        <text x="80" y="160">
          Vertical: L cos φ = W
        </text>
        {line(290, 230, 290, 330, 'Weight')}
        <path d={`M250 ${230 - Math.tan(rad) * 40} L330 ${230 + Math.tan(rad) * 40}`} />
        <text x="45" y="42">
          Bank {value}° · n = {n.toFixed(2)} · stall-speed factor = {Math.sqrt(n).toFixed(2)}
        </text>
      </>
    )
  } else if (kind === 'atmosphere')
    graphic = (
      <>
        {line(80, 280, 80, 40, 'Height')}
        {line(80, 280, 520, 280, 'Temperature →')}
        <path d="M400 280 L200 80 L200 45" />
        <circle cx={400 - (value / 11000) * 200} cy={280 - (value / 11000) * 200} r="7" />
        <text x="280" y="70">
          ISA troposphere
        </text>
        <text x="280" y="105">
          {value} m → {(15 - 0.0065 * value).toFixed(1)}°C
        </text>
        <text x="280" y="140">
          Lapse: 6.5°C / km
        </text>
      </>
    )
  else if (kind === 'parcel')
    graphic = (
      <>
        {line(80, 280, 80, 30, 'Height')}
        {line(80, 280, 520, 280, 'Temperature →')}
        <path d={`M470 270 L${470 - value * 65} 60`} className="av-dashed" />
        <path d="M470 270 L275 60" />
        <path d="M470 270 L372.5 60" className="av-muted-line" />
        <line x1="100" y1="85" x2="135" y2="85" />
        <text x="145" y="90">
          Dry parcel
        </text>
        <line x1="100" y1="115" x2="135" y2="115" className="av-dashed" />
        <text x="145" y="120">
          Environment
        </text>
        <line x1="100" y1="145" x2="135" y2="145" className="av-muted-line" />
        <text x="145" y="150">
          Saturated parcel
        </text>
        <text x="95" y="40">
          At 1000 ft: environment = {(20 - value).toFixed(1)}°C
        </text>
        <text x="95" y="320">
          Dry parcel 17°C · saturated example 18.5°C · start 20°C
        </text>
      </>
    )
  else if (kind === 'altimeter')
    graphic = (
      <>
        <rect x="90" y="70" width="145" height="200" />
        <rect x="345" y="40" width="145" height="230" />
        <text x="130" y="300">
          Cold
        </text>
        <text x="385" y="300">
          Warm
        </text>
        <path d="M90 200 L235 200 L345 165 L490 165" />
        <path d="M90 135 L235 135 L345 85 L490 85" />
        <text x="250" y="120">
          Same pressure
        </text>
        <text x="250" y="235">
          Same MSL pressure
        </text>
      </>
    )
  else if (kind === 'stability')
    graphic = (
      <>
        {line(65, 180, 535, 180, 'Time →')}
        {curve((x) => 180 - 65 * Math.exp(-x / 28) * Math.sin(x / 5))}
        <text x="110" y="55">
          Damped oscillation: amplitude decreases
        </text>
        <text x="110" y="305">
          Restoring tendency alone does not establish damping.
        </text>
      </>
    )
  else if (kind === 'envelope')
    graphic = (
      <>
        {line(65, 280, 535, 280, 'Speed →')}
        {line(65, 280, 65, 35, 'Load n')}
        <path d="M80 275 Q150 235 285 75 L460 75 L460 275" />
        <path d="M110 275 Q180 235 340 75" className="av-dashed" />
        <text x="245" y="55">
          Load limit
        </text>
        <text x="215" y="125">
          Va
        </text>
        <text x="120" y="205">
          Lower weight
        </text>
        <text x="345" y="150">
          Higher weight
        </text>
        <text x="365" y="230">
          Speed limit
        </text>
      </>
    )
  else if (kind === 'wind')
    graphic = (
      <>
        <ellipse cx="300" cy="170" rx="190" ry="110" />
        <ellipse cx="300" cy="170" rx="125" ry="70" />
        <text x="287" y="178">
          L
        </text>
        {line(440, 160, 370, 160, 'Pressure gradient')}
        <path d="M400 110 Q240 40 170 150 Q140 235 270 230" markerEnd={arrow} />
        <text x="100" y="310">
          Surface: anticlockwise + inward (Northern Hemisphere)
        </text>
      </>
    )
  else if (kind === 'wing')
    graphic = (
      <>
        <path d="M130 160 L450 120 L465 160 L135 195 Z" />
        {line(280, 160, 250, 55)}
        {line(280, 160, 280, 55)}
        {line(280, 160, 250, 160)}
        <text x="80" y="45">
          Aerodynamic force
        </text>
        <text x="295" y="60">
          Lift
        </text>
        <text x="125" y="145">
          Induced drag
        </text>
        {line(360, 190, 420, 245, 'Downwash')}
        <path d="M130 195 C80 210 180 230 130 250 C80 270 180 290 130 305 M465 160 C515 180 415 200 465 220 C515 240 415 260 465 280" />
      </>
    )
  else if (kind === 'flow')
    graphic = (
      <>
        <path d="M60 75 Q280 155 540 125 M60 270 Q280 190 540 220" />
        {line(80, 170, 170, 170, 'Wide: slower')}
        {line(260, 170, 480, 170, 'Narrow: faster')}
        <text x="90" y="310">
          For steady incompressible flow: A₁V₁ = A₂V₂
        </text>
      </>
    )
  else if (kind === 'propeller')
    graphic = (
      <>
        {line(100, 270, 480, 270, 'Rotational velocity ωr')}
        {line(480, 270, 480, 100, 'Advance')}
        {line(100, 270, 480, 100, 'Resultant relative motion')}
        <path d="M100 270 L450 55" className="av-dashed" />
        <text x="220" y="65">
          Blade chord
        </text>
        <text x="100" y="315">
          Blade angle − helix angle = blade angle of attack
        </text>
      </>
    )
  else if (kind === 'controls')
    graphic = (
      <>
        <path d="M290 45 L320 150 L490 200 L490 220 L315 200 L330 280 L400 300 L400 315 L290 295 L180 315 L180 300 L250 280 L265 200 L90 220 L90 200 L260 150 Z" />
        {line(290, 175, 290, 40, 'Roll axis')}
        {line(290, 175, 520, 175, 'Pitch axis')}
        <circle cx="290" cy="175" r="8" />
        <text x="350" y="70">
          Yaw: vertical axis
        </text>
        <text x="350" y="95">
          through the CG
        </text>
      </>
    )
  else if (kind === 'clouds')
    graphic = (
      <>
        <path d="M70 115 Q110 65 150 115 Q200 75 250 115 L250 145 L70 145 Z M355 220 Q310 200 335 170 Q320 120 365 105 Q350 60 400 55 Q450 50 455 110 Q505 140 470 180 Q495 220 450 230 Z" />
        <text x="90" y="185">
          Stratus
        </text>
        <text x="80" y="210">
          Layer / drizzle
        </text>
        <text x="345" y="270">
          Cumulonimbus
        </text>
        <text x="345" y="295">
          Deep convection
        </text>
      </>
    )
  else {
    const data: Record<string, string[][]> = {
      energy: [
        ['Force × distance', 'Work / energy'],
        ['Energy ÷ time', 'Power'],
        ['Output ÷ input', 'Efficiency'],
      ],
      airspeed: [
        ['IAS → CAS', 'Aircraft calibration'],
        ['CAS ≈ EAS', 'Low-speed assumption'],
        ['EAS → TAS', 'Density correction'],
      ],
      compass: [
        ['True heading', 'Geographic north'],
        ['− variation', 'Magnetic heading'],
        ['− deviation', 'Compass heading'],
      ],
      mass: [
        ['Take-off mass', 'Empty + traffic + fuel'],
        ['− fuel consumed', 'Conservation of mass'],
        ['Current mass', 'Remaining total'],
      ],
      humidity: [
        ['Actual vapour e', 'Moisture contribution'],
        ['Saturation es(T)', 'Temperature dependent'],
        ['100 × e / es', 'Relative humidity %'],
      ],
      weatherchart: [
        ['Time + location', 'Issue / valid / coverage'],
        ['Level + symbols', 'Surface or upper air?'],
        ['Inference + limits', 'What evidence is missing?'],
      ],
    }
    const d = data[kind] ?? data.energy
    graphic = (
      <>
        {d.map((b, i) => (
          <g key={b[0]}>
            {box(35 + i * 185, 125, b[0], b[1])}
            {i < 2 && line(190 + i * 185, 160, 215 + i * 185, 160)}
          </g>
        ))}
      </>
    )
  }
  const slider =
    kind === 'turn'
      ? { label: 'Bank angle (degrees)', min: 0, max: 60, step: 5 }
      : kind === 'angles'
        ? { label: 'Pitch angle (degrees)', min: 0, max: 18, step: 1 }
        : kind === 'atmosphere'
          ? { label: 'ISA altitude (metres)', min: 0, max: 11000, step: 500 }
          : kind === 'parcel'
            ? { label: 'Environmental lapse rate (°C / 1000 ft)', min: 0, max: 4, step: 0.5 }
            : null
  return (
    <figure className="av-diagram">
      <svg viewBox="0 0 600 345" role="img" aria-labelledby={`${uid}-title`}>
        <title id={`${uid}-title`}>{descriptions[kind]}</title>
        <defs>
          <marker id={uid} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
            <path d="M0 0 L6 3 L0 6 Z" className="av-arrow" />
          </marker>
        </defs>
        {graphic}
      </svg>
      {slider && (
        <label>
          {slider.label}: {value}
          <input
            type="range"
            min={slider.min}
            max={slider.max}
            step={slider.step}
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
          />
        </label>
      )}
      <figcaption>{descriptions[kind]}</figcaption>
    </figure>
  )
}

export function AviationSourceFigure({ kind, caption }: { kind: string; caption: string }) {
  const [large, setLarge] = useState(false)
  const name = kind.replace('aviation-', '')
  if (name === 'beam' || name === 'thrust')
    return (
      <figure className="av-diagram">
        <svg viewBox="0 0 600 180" role="img" aria-label={caption}>
          {name === 'beam' ? (
            <>
              <path d="M100 80 H500 M100 80 L80 120 H120 Z M450 80 V145" />
              <text x="140" y="55">
                M₁ = 40 Nm ↺
              </text>
              <text x="320" y="55">
                M₂ = 16 Nm ↻
              </text>
              <text x="465" y="125">
                F = 4 N ↓
              </text>
              <text x="260" y="150">
                r = ?
              </text>
            </>
          ) : (
            <>
              <path d="M80 90 H200 M350 90 H510 M500 80 L510 90 L500 100" />
              <text x="85" y="65">
                D ←
              </text>
              <text x="360" y="65">
                T = 2000 N →
              </text>
              <text x="220" y="105">
                Aircraft
              </text>
            </>
          )}
        </svg>
        <figcaption>{caption}</figcaption>
      </figure>
    )
  if (!['figure1', 'figure2', 'figure3', 'figure4', 'afm'].includes(name)) return null
  return (
    <figure className={`av-source-figure ${large ? 'av-large' : ''}`}>
      <img src={`/api/v1/study/figures/${name}.png`} alt={caption} />
      <figcaption>{caption}</figcaption>
      <button type="button" onClick={() => setLarge(!large)}>
        {large ? 'Fit figure' : 'Enlarge figure'}
      </button>
    </figure>
  )
}
