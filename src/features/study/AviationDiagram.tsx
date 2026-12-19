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

const descriptionsHu: Record<keyof typeof descriptions, string> = {
  vectors:
    'A légsebesség és a szélvektor összege a földhöz viszonyított sebesség. A nyilak a mozgás irányába mutatnak.',
  forces:
    'Ideális, egyenes, egyenletes, vízszintes repülésben az erők egyensúlyban vannak. A nyilak hossza szemléltető jellegű.',
  energy: 'A munkavégzés energiát ad át. A teljesítmény az időegységenként átadott energia.',
  flow: 'Szűkülő áramcsőben a közel összenyomhatatlan áramlás gyorsul. Azonos áramvonal mentén hasonlítsd össze a pontokat.',
  angles:
    'A bólintásnak, a beállítási szögnek, a pályaszögnek és az állásszögnek más a viszonyítási alapja.',
  lift: 'Szemléltető felhajtóerő-görbe. A kritikus szög és a tényező a szárnyprofiltól és a körülményektől függ.',
  wing: 'A véges szárny leáramlása hátradönti a légierőt. A hátrafelé mutató összetevő az indukált ellenállás.',
  drag: 'Vízszintes repülésben a sebességgel nő a káros és csökken az indukált ellenállás. Összegüknek minimuma van.',
  flaps:
    'Görbék behúzott és kitérített fékszárnnyal. A kilépőél fékszárnya növelheti a maximális CL-t, miközben a kritikus szög csökken.',
  controls: 'Az elsődleges kormányszerv a súlyponton átmenő megfelelő tengely körül forgat.',
  stability:
    'A pozitív statikus stabilitás kezdeti visszatérítő hatás. A dinamikai stabilitást az amplitúdó időbeli változása mutatja.',
  turn: 'Koordinált vízszintes fordulóban a felhajtóerő függőleges összetevője tart egyensúlyt a súllyal.',
  propeller:
    'A helyi áramlást a tengelyirányú haladás és a forgás együtt adja. A lapát állásszöge a lapátszög és a helyi áramlási szög különbsége.',
  climb:
    'Állandósult emelkedésben a szöget a vonóerő-többlet, a függőleges sebességet a teljesítménytöbblet határozza meg.',
  envelope:
    'Szemléltető pozitív terhelési tartomány. A Va nem véd minden kormánymozdulattól és széllökéstől. A rajz nem típusadat.',
  airspeed: 'A légsebességek átszámításához a gép kalibrációja és a légköri adatok is kellenek.',
  compass:
    'A keleti eltérést pozitívan számoljuk. A valódi iránytól az iránytű felé haladva kivonjuk a korrekciókat, visszafelé hozzáadjuk.',
  mass: 'Az elégetett üzemanyag a pillanatnyi össztömeget csökkenti. A felszálláskori üzemanyag a korábbi állapot része.',
  atmosphere:
    'Az ISA a viszonyítás alapja. Adott nyomáson a nagyobb tényleges hőmérséklet kisebb sűrűséget jelent.',
  altimeter:
    'Azonos tengerszinti nyomásnál meleg és hideg légoszlopban eltérő valós magasságban van ugyanaz a nyomási felület.',
  wind: 'Az északi féltekén a gradiensből eredő erő a ciklon felé mutat, a felszíni szél balra forogva tart befelé.',
  humidity:
    'A relatív páratartalom hányados. Azonos vízgőznyomás mellett a telítési nyomás változásával az RH is változik.',
  parcel:
    'Azonos magasságban hasonlítsd össze a légelemet és a környezetét. A melegebb légelem általában tovább emelkedik.',
  clouds:
    'A felhő szerkezete folyamatokra és veszélyekre utalhat. Erősségük megítéléséhez más adat is kell.',
  weatherchart:
    'Előbb az érvényességi időt, a helyet, a szintet és a jeleket ellenőrizd. Csak ezután vonj le következtetést.',
}
export function AviationDiagram({ kind, hu = false }: { kind: string; hu?: boolean }) {
  const t = (en: string, magyar: string) => (hu ? magyar : en)
  const description = hu ? descriptionsHu[kind] : descriptions[kind]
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
        {line(70, 220, 350, 220, t('Air velocity', 'Légsebesség'))}
        {line(350, 220, 440, 100, t('Wind', 'Szél'))}
        {line(70, 220, 440, 100, t('Ground velocity', 'Föld feletti sebesség'))}
        <text x="70" y="260">
          {t('Add vectors head to tail.', 'A következő vektor az előző végén kezdődik.')}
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
          {t('Thrust T', 'Vonóerő T')}
        </text>
        <text x="135" y="245">
          {t('Drag D', 'Ellenállás D')}
        </text>
        <text x="175" y="55">
          {t('Lift ⟂ flight path', 'Felhajtóerő ⟂ pálya')}
        </text>
        <text x="305" y="300">
          {t('Weight W', 'Súly W')}
        </text>
        <text x="85" y="35">
          {t(
            'Steady climb: L = W cos γ; T − D = W sin γ',
            'Emelkedésben L = W cos γ, T − D = W sin γ',
          )}
        </text>
        <text x="370" y="245">
          {t('Flight-path angle γ', 'Pályaszög γ')}
        </text>
      </>
    )
  else if (kind === 'forces')
    graphic = (
      <>
        <path d="M190 160 Q250 130 390 160 L300 173 Z" />
        {line(290, 155, 290, 45, t('Lift', 'Felhajtóerő'))}
        {line(290, 175, 290, 280, t('Weight', 'Súly'))}
        {line(370, 160, 520, 160, t('Thrust', 'Vonóerő'))}
        {line(200, 160, 70, 160, t('Drag', 'Ellenállás'))}
        <text x="75" y="315">
          {t('Level equilibrium: L = W and T = D.', 'Vízszintes egyensúlyban L = W és T = D.')}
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
          {t('Chord', 'Húr')}
        </text>
        <line x1="350" y1="65" x2="390" y2="65" className="av-dashed" />
        <text x="400" y="70">
          {t('Body axis', 'Törzstengely')}
        </text>
        <line x1="350" y1="90" x2="390" y2="90" className="av-muted-line" />
        <text x="400" y="95">
          {t('Flight path γ = 3°', 'Pályaszög γ = 3°')}
        </text>
        <text x="75" y="70">
          {t('Incidence i = 2°', 'Beállítás i = 2°')}
        </text>
        <text x="75" y="100">
          α = θ + i − γ = {a - 1}°
        </text>
      </>
    )
  } else if (kind === 'lift' || kind === 'flaps')
    graphic = (
      <>
        {line(70, 270, 530, 270, t('Angle of attack →', 'Állásszög →'))}
        {line(70, 270, 70, 35, 'CL')}
        {curve((x) => 270 - (x < 55 ? x * 3.1 : 170.5 - (x - 55) * 2.8))}
        {kind === 'flaps' &&
          curve((x) => 235 - (x < 43 ? x * 4 : 172 - (x - 43) * 3.1), 'av-dashed')}
        <text x="320" y="70">
          {kind === 'flaps'
            ? t('Flapped: higher maximum', 'Fékszárnnyal nagyobb')
            : t('Critical angle', 'Kritikus szög')}
        </text>
        <text x="370" y="180">
          {t('Separation', 'Leválás')}
        </text>
      </>
    )
  else if (kind === 'drag')
    graphic = (
      <>
        {line(70, 275, 540, 275, t('Speed →', 'Sebesség →'))}
        {line(70, 275, 70, 25, t('Drag', 'Ellenállás'))}
        {curve((x) => 265 - 0.024 * x * x, 'av-dashed')}
        {curve((x) => 265 - 9000 / ((x + 7) * (x + 7)), 'av-muted-line')}
        {curve((x) => 265 - 0.024 * x * x - 9000 / ((x + 7) * (x + 7)))}
        <text x="370" y="115">
          {t('Parasite', 'Káros')}
        </text>
        <text x="105" y="135">
          {t('Induced', 'Indukált')}
        </text>
        <text x="260" y="190">
          {t('Total', 'Összes')}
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
          {t('Lift L', 'Felhajtóerő L')}
        </text>
        <text x="80" y="160">
          {t('Vertical: L cos φ = W', 'Függőleges L cos φ = W')}
        </text>
        {line(290, 230, 290, 330, t('Weight', 'Súly'))}
        <path d={`M250 ${230 - Math.tan(rad) * 40} L330 ${230 + Math.tan(rad) * 40}`} />
        <text x="45" y="42">
          {t('Bank', 'Bedöntés')} {value}° · n = {n.toFixed(2)} ·{' '}
          {t('stall-speed factor', 'átesési szorzó')} = {Math.sqrt(n).toFixed(2)}
        </text>
      </>
    )
  } else if (kind === 'atmosphere')
    graphic = (
      <>
        {line(80, 280, 80, 40, t('Height', 'Magasság'))}
        {line(80, 280, 520, 280, t('Temperature →', 'Hőmérséklet →'))}
        <path d="M400 280 L200 80 L200 45" />
        <circle cx={400 - (value / 11000) * 200} cy={280 - (value / 11000) * 200} r="7" />
        <text x="280" y="70">
          {t('ISA troposphere', 'ISA-troposzféra')}
        </text>
        <text x="280" y="105">
          {value} m → {(15 - 0.0065 * value).toFixed(1)}°C
        </text>
        <text x="280" y="140">
          {t('Lapse: 6.5°C / km', 'Hűlés 6,5 °C/km')}
        </text>
      </>
    )
  else if (kind === 'parcel')
    graphic = (
      <>
        {line(80, 280, 80, 30, t('Height', 'Magasság'))}
        {line(80, 280, 520, 280, t('Temperature →', 'Hőmérséklet →'))}
        <path d={`M470 270 L${470 - value * 65} 60`} className="av-dashed" />
        <path d="M470 270 L275 60" />
        <path d="M470 270 L372.5 60" className="av-muted-line" />
        <line x1="100" y1="85" x2="135" y2="85" />
        <text x="145" y="90">
          {t('Dry parcel', 'Száraz légelem')}
        </text>
        <line x1="100" y1="115" x2="135" y2="115" className="av-dashed" />
        <text x="145" y="120">
          {t('Environment', 'Környezet')}
        </text>
        <line x1="100" y1="145" x2="135" y2="145" className="av-muted-line" />
        <text x="145" y="150">
          {t('Saturated parcel', 'Telített légelem')}
        </text>
        <text x="95" y="40">
          {t('At 1000 ft: environment', '1000 ft-on a környezet')} = {(20 - value).toFixed(1)}°C
        </text>
        <text x="95" y="320">
          {t(
            'Dry parcel 17°C · saturated example 18.5°C · start 20°C',
            'Száraz 17 °C · telített 18,5 °C · kezdet 20 °C',
          )}
        </text>
      </>
    )
  else if (kind === 'altimeter')
    graphic = (
      <>
        <rect x="90" y="70" width="145" height="200" />
        <rect x="345" y="40" width="145" height="230" />
        <text x="130" y="300">
          {t('Cold', 'Hideg')}
        </text>
        <text x="385" y="300">
          {t('Warm', 'Meleg')}
        </text>
        <path d="M90 200 L235 200 L345 165 L490 165" />
        <path d="M90 135 L235 135 L345 85 L490 85" />
        <text x="250" y="120">
          {t('Same pressure', 'Azonos nyomás')}
        </text>
        <text x="250" y="235">
          {t('Same MSL pressure', 'Azonos tengerszinti nyomás')}
        </text>
      </>
    )
  else if (kind === 'stability')
    graphic = (
      <>
        {line(65, 180, 535, 180, t('Time →', 'Idő →'))}
        {curve((x) => 180 - 65 * Math.exp(-x / 28) * Math.sin(x / 5))}
        <text x="110" y="55">
          {t('Damped oscillation: amplitude decreases', 'Csillapodó lengés, csökkenő amplitúdó')}
        </text>
        <text x="110" y="305">
          {t(
            'Restoring tendency alone does not establish damping.',
            'A visszatérítő hatás önmagában nem jelent csillapítást.',
          )}
        </text>
      </>
    )
  else if (kind === 'envelope')
    graphic = (
      <>
        {line(65, 280, 535, 280, t('Speed →', 'Sebesség →'))}
        {line(65, 280, 65, 35, t('Load n', 'Terhelés n'))}
        <path d="M80 275 Q150 235 285 75 L460 75 L460 275" />
        <path d="M110 275 Q180 235 340 75" className="av-dashed" />
        <text x="245" y="55">
          {t('Load limit', 'Terhelési határ')}
        </text>
        <text x="215" y="125">
          Va
        </text>
        <text x="120" y="205">
          {t('Lower weight', 'Kisebb súly')}
        </text>
        <text x="345" y="150">
          {t('Higher weight', 'Nagyobb súly')}
        </text>
        <text x="365" y="230">
          {t('Speed limit', 'Sebességhatár')}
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
        {line(440, 160, 370, 160, t('Pressure gradient', 'Nyomásgradiens'))}
        <path d="M400 110 Q240 40 170 150 Q140 235 270 230" markerEnd={arrow} />
        <text x="100" y="310">
          {t(
            'Surface: anticlockwise + inward (Northern Hemisphere)',
            'Felszíni szél az északi féltekén, balra és befelé',
          )}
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
          {t('Aerodynamic force', 'Légierő')}
        </text>
        <text x="295" y="60">
          {t('Lift', 'Felhajtóerő')}
        </text>
        <text x="125" y="145">
          {t('Induced drag', 'Indukált ellenállás')}
        </text>
        {line(360, 190, 420, 245, t('Downwash', 'Leáramlás'))}
        <path d="M130 195 C80 210 180 230 130 250 C80 270 180 290 130 305 M465 160 C515 180 415 200 465 220 C515 240 415 260 465 280" />
      </>
    )
  else if (kind === 'flow')
    graphic = (
      <>
        <path d="M60 75 Q280 155 540 125 M60 270 Q280 190 540 220" />
        {line(80, 170, 170, 170, t('Wide: slower', 'Tágabb, lassabb'))}
        {line(260, 170, 480, 170, t('Narrow: faster', 'Szűkebb, gyorsabb'))}
        <text x="90" y="310">
          {t(
            'For steady incompressible flow: A₁V₁ = A₂V₂',
            'Állandósult, összenyomhatatlan áramlásban A₁V₁ = A₂V₂',
          )}
        </text>
      </>
    )
  else if (kind === 'propeller')
    graphic = (
      <>
        {line(100, 270, 480, 270, t('Rotational velocity ωr', 'Kerületi sebesség ωr'))}
        {line(480, 270, 480, 100, t('Advance', 'Haladás'))}
        {line(100, 270, 480, 100, t('Resultant relative motion', 'Eredő relatív mozgás'))}
        <path d="M100 270 L450 55" className="av-dashed" />
        <text x="220" y="65">
          {t('Blade chord', 'Lapáthúr')}
        </text>
        <text x="100" y="315">
          {t(
            'Blade angle − helix angle = blade angle of attack',
            'Lapátszög − áramlási szög = a lapát állásszöge',
          )}
        </text>
      </>
    )
  else if (kind === 'controls')
    graphic = (
      <>
        <path d="M290 45 L320 150 L490 200 L490 220 L315 200 L330 280 L400 300 L400 315 L290 295 L180 315 L180 300 L250 280 L265 200 L90 220 L90 200 L260 150 Z" />
        {line(290, 175, 290, 40, t('Roll axis', 'Hossztengely'))}
        {line(290, 175, 520, 175, t('Pitch axis', 'Kereszttengely'))}
        <circle cx="290" cy="175" r="8" />
        <text x="350" y="70">
          {t('Yaw: vertical axis', 'Legyezés a függőleges tengely')}
        </text>
        <text x="350" y="95">
          {t('through the CG', 'körül, a súlyponton át')}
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
          {t('Layer / drizzle', 'Réteg, szitálás')}
        </text>
        <text x="345" y="270">
          Cumulonimbus
        </text>
        <text x="345" y="295">
          {t('Deep convection', 'Mély konvekció')}
        </text>
      </>
    )
  else {
    const data: Record<string, string[][]> = {
      energy: [
        [t('Force × distance', 'Erő × út'), t('Work / energy', 'Munka, energia')],
        [t('Energy ÷ time', 'Energia / idő'), t('Power', 'Teljesítmény')],
        [t('Output ÷ input', 'Hasznos / bevitt'), t('Efficiency', 'Hatásfok')],
      ],
      airspeed: [
        ['IAS → CAS', t('Aircraft calibration', 'Kalibráció')],
        ['CAS ≈ EAS', t('Low-speed assumption', 'Kis sebességnél')],
        ['EAS → TAS', t('Density correction', 'Sűrűségkorrekció')],
      ],
      compass: [
        [t('True heading', 'Valódi irány'), t('Geographic north', 'Földrajzi észak')],
        [t('− variation', '− variáció'), t('Magnetic heading', 'Mágneses irány')],
        [t('− deviation', '− deviáció'), t('Compass heading', 'Iránytűirány')],
      ],
      mass: [
        [
          t('Take-off mass', 'Felszállótömeg'),
          t('Empty + traffic + fuel', 'Üres + teher + üzemanyag'),
        ],
        [t('− fuel consumed', '− fogyasztás'), t('Conservation of mass', 'Tömegmegmaradás')],
        [t('Current mass', 'Össztömeg'), t('Remaining total', 'Jelenlegi tömeg')],
      ],
      humidity: [
        [t('Actual vapour e', 'Gőznyomás e'), t('Moisture contribution', 'Vízgőztartalom')],
        [t('Saturation es(T)', 'Telítés es(T)'), t('Temperature dependent', 'Hőmérsékletfüggő')],
        ['100 × e / es', t('Relative humidity %', 'Relatív páratartalom %')],
      ],
      weatherchart: [
        [t('Time + location', 'Idő és hely'), t('Issue / valid / coverage', 'Kiadás, érvényesség')],
        [
          t('Level + symbols', 'Szint és jelek'),
          t('Surface or upper air?', 'Felszín vagy magaslégkör?'),
        ],
        [
          t('Inference + limits', 'Értelmezés'),
          t('What evidence is missing?', 'Milyen adat hiányzik?'),
        ],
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
      ? { label: t('Bank angle (degrees)', 'Bedöntési szög (fok)'), min: 0, max: 60, step: 5 }
      : kind === 'angles'
        ? { label: t('Pitch angle (degrees)', 'Bólintási szög (fok)'), min: 0, max: 18, step: 1 }
        : kind === 'atmosphere'
          ? {
              label: t('ISA altitude (metres)', 'ISA-magasság (méter)'),
              min: 0,
              max: 11000,
              step: 500,
            }
          : kind === 'parcel'
            ? {
                label: t(
                  'Environmental lapse rate (°C / 1000 ft)',
                  'Környezeti gradiens (°C / 1000 ft)',
                ),
                min: 0,
                max: 4,
                step: 0.5,
              }
            : null
  return (
    <figure className="av-diagram">
      <svg viewBox="0 0 600 345" role="img" aria-labelledby={`${uid}-title`}>
        <title id={`${uid}-title`}>{description}</title>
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
      <figcaption>{description}</figcaption>
    </figure>
  )
}

export function AviationSourceFigure({
  kind,
  caption: original,
  hu = false,
}: {
  kind: string
  caption: string
  hu?: boolean
}) {
  const t = (en: string, magyar: string) => (hu ? magyar : en)
  const [large, setLarge] = useState(false)
  const name = kind.replace('aviation-', '')
  const caption = !hu
    ? original
    : name === 'beam'
      ? 'F = 4 N, M₁ = 40 Nm, M₂ = 16 Nm. Az M₁ iránya ellentétes az M₂ és az F erő nyomatékával.'
      : name === 'thrust'
        ? 'A T = 2000 N vonóerő a D ellenállással ellentétes irányú.'
        : name === 'afm'
          ? 'Eredeti AFM-kalibrációs ábra. A forrás piros segédvonala a leolvasást is megmutatja.'
          : 'Eredeti történeti térkép. Aktuális repüléstervezésre nem használható.'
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
                {t('Aircraft', 'Repülőgép')}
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
        {large ? t('Fit figure', 'Ábra illesztése') : t('Enlarge figure', 'Ábra nagyítása')}
      </button>
    </figure>
  )
}
