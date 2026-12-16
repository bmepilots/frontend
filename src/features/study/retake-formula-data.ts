import type { Exercise } from './types'

export type Entry = { title: string; equations: string[]; units: string }
function entry(title: string, units: string, ...equations: string[]): Entry {
  return { title, units, equations }
}
const tex = String.raw

export function formulaBook(hu: boolean): Record<string, Entry> {
  const t = (en: string, magyar: string) => (hu ? magyar : en)
  return {
    lime: entry(
      t('Lime dose and purity', 'Mészadag és tisztaság'),
      t(
        'CH and free CO₂ in mmol/L. D is pure CaO in g/m³. V is m³/day, w is the CaO mass fraction (pure = 1). Both masses are kg/day.',
        'CH a karbonátkeménység, CO₂ a szabad szén-dioxid, mindkettő mmol/l. D a tiszta CaO adagja g/m³-ben. V a vízmennyiség m³/nap, w a CaO tömegtörtje (tiszta anyagnál 1). A tömegek kg/nap egységűek.',
      ),
      tex`D=56(\mathrm{CH}+c_{\rm CO_2})`,
      tex`m_{\rm CaO}=\frac{DV}{1000},\quad m_{\rm mix}=\frac{DV}{1000w}`,
    ),
    limeMg: entry(
      t('Lime with a separate Mg term', 'Mészadag külön magnéziumtaggal'),
      t(
        'Only for the earlier model. KK, MgK and free CO₂ are carbonate hardness, magnesium hardness and dissolved CO₂ in mmol/L. D in g/m³, V in m³/day, m in kg/day.',
        'A korábbi modellben KK a karbonátkeménység, MgK a külön magnéziumkeménység és CO₂ a szabad szén-dioxid, mind mmol/l. D g/m³-ben, V m³/nap, m kg/nap.',
      ),
      tex`D=56(\mathrm{KK}+\mathrm{MgK}+c_{\rm CO_2})`,
      tex`m_{\rm CaO}=DV/1000`,
    ),
    hardness: entry(
      t('Hardness as CaO', 'Vízkeménység CaO-ban'),
      t(
        'c is each salt concentration in mg/L, M its molar mass in g/mol. For one Ca or Mg per formula unit, H is mg CaO/L. Add carbonate (CH) and noncarbonate (NCH) hardness.',
        'c a só koncentrációja mg/l-ben, M a moláris tömege g/mol-ban. Képletegységenként egy Ca vagy Mg esetén H egysége mg CaO/l. CH a karbonát-, NCH a nemkarbonát-keménység.',
      ),
      tex`H_i=56\frac{c_i}{M_i},\quad H_{\rm total}=H_{\rm CH}+H_{\rm NCH}`,
    ),
    formationG: entry(
      t('Gibbs energy from formation data', 'Gibbs-szabadenergia képződési adatokból'),
      t(
        'ΔfG° and ΔrG° in kJ/mol. ν is the positive stoichiometric coefficient, p denotes products and r reactants. Match phases.',
        'ΔfG° a képződési, ΔrG° a reakcióhoz tartozó szabadenergia kJ/mol-ban. ν a pozitív együttható, p a termékeket, r a kiindulási anyagokat jelöli. Figyelj a halmazállapotra.',
      ),
      tex`\Delta_rG^\circ=\sum_p\nu_i\Delta_fG_i^\circ-\sum_r\nu_i\Delta_fG_i^\circ`,
    ),
    formationH: entry(
      t('Hess’s law from formation enthalpies', 'Hess-törvény képződéshőkből'),
      t(
        'ΔfH° and ΔrH° in kJ/mol. Sum products (p) minus reactants (r) using coefficients ν and matching phases. For exothermic combustion, m in g and M in g/mol give released heat in MJ.',
        'ΔfH° a képződéshő, ΔrH° a reakcióentalpia kJ/mol-ban. p a termék, r a kiindulási anyag, ν a pozitív együttható. Exoterm égésnél m grammban, M g/mol-ban, Q a leadott hő MJ-ban.',
      ),
      tex`\Delta_rH^\circ=\sum_p\nu_i\Delta_fH_i^\circ-\sum_r\nu_i\Delta_fH_i^\circ`,
      tex`Q_{\rm out}=-\frac{m\Delta_rH^\circ}{1000 M}`,
    ),
    hess: entry(
      t('Hess cycle · graphite to diamond', 'Hess-körfolyamat · grafitból gyémánt'),
      t(
        'Use signed combustion enthalpies in kJ/mol for A and B burning to the same products. Reverse a step by changing its sign.',
        'A és B azonos végtermékig történő égésének előjeles entalpiája kJ/mol-ban. Megfordított reakciónál előjelet váltunk.',
      ),
      tex`\Delta H_{A\to B}=\Delta_cH_A-\Delta_cH_B`,
    ),
    gibbs: entry(
      t('Gibbs energy and threshold temperature', 'Gibbs-szabadenergia és határhőmérséklet'),
      t(
        'ΔH and ΔG in kJ/mol, ΔS in J/(mol·K). T and the zero crossing T₀ in kelvin. Assume ΔH and ΔS constant.',
        'ΔH és ΔG kJ/mol, ΔS J/(mol·K). T és a ΔG = 0-hoz tartozó T₀ kelvinben értendő. ΔH és ΔS állandó.',
      ),
      tex`\Delta G=\Delta H-\frac{T\Delta S}{1000},\qquad T_0=\frac{1000\Delta H}{\Delta S}`,
    ),
    air: entry(
      t('Excess air from flue gas', 'Légfelesleg füstgázból'),
      t(
        'Use O₂ and N₂ as volume percentages on the same basis. Complete combustion, no fuel nitrogen. λ is dimensionless, E is excess air in %. The last shortcut estimates λ from dry O₂ only.',
        'O₂ és N₂ azonos alapon mért térfogatszázalékok. Teljes égést és nitrogénmentes tüzelőanyagot feltételezünk. λ dimenzió nélküli, E a légfelesleg %-ban. Az utolsó közelítés száraz füstgázra való.',
      ),
      tex`\lambda=\frac{21}{21-79\,O_2/N_2},\qquad E=100(\lambda-1)`,
      tex`\lambda_{\rm approx}\approx\frac{21}{21-O_{2,\rm dry}}`,
    ),
    decay: entry(
      t('Half-life', 'Felezési idő'),
      t(
        't and half-life T use the same time unit. n counts half-lives. Initial A₀ and final A share Bq or MBq. f is the remaining fraction.',
        't és a T felezési idő azonos időegységű, n a felezések száma. A₀ a kezdeti, A a maradék aktivitás azonos egységben (Bq vagy MBq). f a megmaradt hányad.',
      ),
      tex`n=\frac{t}{T},\quad f=2^{-n},\quad A=A_0 f`,
      tex`t=T\log_2(1/f)`,
    ),
    gas: entry(
      t('Sealed rigid cylinder', 'Merev, zárt palack'),
      t(
        'θ is °C, T is K. Use absolute pressures p₁ and p₂ in the same unit, e.g. bar. Volume and amount are fixed.',
        'θ a hőmérséklet °C-ban, T kelvinben. p₁ és p₂ azonos egységű abszolút nyomás, például bar. A térfogat és az anyagmennyiség állandó.',
      ),
      tex`T=\theta+273.15,\qquad p_2=p_1\frac{T_2}{T_1}`,
    ),
    corrosion: entry(
      t('Uniform corrosion per year', 'Éves egyenletes korrózió'),
      t(
        'j in mA/cm², area S in cm², t in seconds per year. Q in C, M in g/mol, z electrons per atom, F in C/mol, ρ in g/cm³. m in g, d in mm for one year at 100% efficiency.',
        'j mA/cm²-ben, S a felület cm²-ben, t egy év másodpercben. Q coulomb, M g/mol, z az atomonkénti elektronszám, F C/mol, ρ g/cm³. m grammban, d az éves veszteség mm-ben, 100% áramhatásfoknál.',
      ),
      tex`Q=\frac{jSt}{1000},\qquad m=\frac{QM}{zF}`,
      tex`d=\frac{10m}{\rho S}=\frac{jtM}{100zF\rho}`,
    ),
    electrolysis: entry(
      t('Electrolysis and current efficiency', 'Elektrolízis és áramhatásfok'),
      t(
        'I in A, t in seconds, Q in C, M in g/mol, z electrons per ion, F in C/mol. η is the efficiency fraction. Masses are in g. Divide by 1000 for kg.',
        'I az áram amperben, t másodpercben, Q coulombban, M g/mol, z az iononkénti elektronszám, F C/mol. η az áramhatásfok tört alakban. Az eredmény gramm, kg-hoz ossz 1000-rel.',
      ),
      tex`Q=It,\quad m_{\rm th}=\frac{ItM}{zF},\quad m=\eta m_{\rm th}`,
    ),
    amount: entry(
      t('Amount and oxygen in water', 'Anyagmennyiség és oxigén a vízben'),
      t(
        'm in g, molar masses M in g/mol. One mol water contains one mol of oxygen atoms. n in mol, mO in g.',
        'm a víztömeg g-ban, M a moláris tömeg g/mol-ban. Egy mol vízben egy mol oxigénatom van. n molban, az oxigén tömege grammban adódik.',
      ),
      tex`n=\frac{m}{M_{\rm H_2O}},\qquad m_O=nM_O`,
    ),
    ratio: entry(
      t('Water to cement ratio', 'Víz–cement arány'),
      t(
        'C is cement mass, W is planned water, ΔW is added water, all in kg. Both planned r and actual r′ are mass ratios.',
        'C a cement, W a tervezett víz, ΔW az extra víz tömege kg-ban. r a tervezett, r′ a tényleges dimenzió nélküli tömegarány.',
      ),
      tex`W=rC,\qquad r'=\frac{W+\Delta W}{C}`,
    ),
    kinetics: entry(
      t('First-order decomposition', 'Elsőrendű bomlás'),
      t(
        'f is the fraction remaining. A rate constant k in s⁻¹ gives t in s. Divide by 60 for minutes.',
        'f a megmaradt hányad. A k sebességi állandó s⁻¹ egysége esetén t másodpercben adódik. Perchez ossz 60-nal.',
      ),
      tex`t=-\frac{\ln f}{k},\quad f=\frac{[A]}{[A]_0}`,
    ),
    ice: entry(
      t('N₂O₄ ⇌ 2 NO₂ equilibrium', 'N₂O₄ ⇌ 2 NO₂ egyensúly'),
      t(
        'c₀ is initial N₂O₄, initial NO₂ is zero. Use the given Kc convention with concentrations in mol/L. x is dissociated N₂O₄ in mol/L.',
        'c₀ a kezdeti N₂O₄, kezdetben nincs NO₂. Kc a feladat mol/l alapú egyensúlyi állandója. x az elbomlott N₂O₄ koncentrációja mol/l-ben.',
      ),
      tex`x=\frac{\sqrt{K_c^2+16K_c c_0}-K_c}{8}`,
      tex`[\mathrm{N_2O_4}]=c_0-x,\quad [\mathrm{NO_2}]=2x`,
    ),
    lhv: entry(
      t('Heating value', 'Fűtőérték'),
      t(
        'h and w are hydrogen and moisture mass fractions. W is kg water per kg of fuel. Use 2500 kJ/kg of water and HHV in kJ/kg of fuel to obtain LHV in kJ/kg of fuel.',
        'h a hidrogén, w a nedvesség tömegtörtje. W kg víz/kg tüzelőanyag. A víz korrekciója 2500 kJ/kg víz. Az égéshő (HHV) és fűtőérték (LHV) kJ/kg tüzelőanyagban értendő.',
      ),
      tex`W=9h+w,\quad \mathrm{LHV}=\mathrm{HHV}-2500W`,
    ),
    boiler: entry(
      t('Steam boiler fuel', 'Gőzkazán tüzelőanyag-igénye'),
      t(
        'm is kg of water per hour, c in kJ/(kg·K), ΔT in K, L in kJ/kg. Q is MJ per hour, η is efficiency as a fraction and H is heating value in MJ/kg. Fuel use B in kg/h.',
        'm az óránkénti víztömeg kg-ban, c a fajhő kJ/(kg·K), ΔT kelvin, L a párolgáshő kJ/kg. Q az óránkénti hő MJ-ban, η a hatásfok tört alakban, H a fűtőérték MJ/kg-ban. B a fogyasztás kg/h-ban.',
      ),
      tex`Q_s=\frac{mc\Delta T}{1000},\quad Q=\frac{m(c\Delta T+L)}{1000}`,
      tex`B=\frac{Q}{\eta H}`,
    ),
    flow: entry(
      t('Continuity and Bernoulli', 'Folytonosság és Bernoulli'),
      t(
        'A in m², v in m/s, ρ in kg/m³, g in m/s², height h in m. Both pressures p in Pa. Steady incompressible flow without losses.',
        'A keresztmetszet m², v sebesség m/s, ρ sűrűség kg/m³, g gyorsulás m/s², h magasság m. Mindkét nyomás Pa. Állandósult, veszteségmentes, összenyomhatatlan áramlásra.',
      ),
      tex`\frac{A_2}{A_1}=\frac{v_1}{v_2}`,
      tex`p_2=p_1+\frac{\rho}{2}(v_1^2-v_2^2)+\rho g(h_1-h_2)`,
    ),
    viscosity: entry(
      t('Viscosity index', 'Viszkozitási index'),
      t(
        'U is the measured oil, L and H the matching references. Use all three viscosities at 40 °C in mm²/s. The classic VI is dimensionless.',
        'U a vizsgált olaj, L és H a hozzá illő referenciaolajok 40 °C-on mért viszkozitása mm²/s-ban. A klasszikus VI dimenzió nélküli.',
      ),
      tex`\mathrm{VI}=100\frac{L-U}{L-H}`,
    ),
    nernst: entry(
      t('Zinc–copper cell at 25 °C', 'Cink–réz cella 25 °C-on'),
      t(
        'Use reduction potentials in V, both concentrations in mol/L. Q is dimensionless for this ideal ratio. Two electrons are transferred. E is in V.',
        'A redukciós potenciálok V-ban, a koncentrációk mol/l-ben szerepelnek. Q dimenzió nélküli ideális arány. Két elektron vesz részt az átmenetben. E voltban adódik.',
      ),
      tex`E^\circ=E^\circ_{\rm Cu}-E^\circ_{\rm Zn},\quad Q=\frac{[\mathrm{Zn}^{2+}]}{[\mathrm{Cu}^{2+}]}`,
      tex`E=E^\circ-\frac{0.059}{2}\log_{10} Q`,
    ),
    wash: entry(
      t('Coal washing', 'Szénmosás'),
      t(
        'Feed F, clean coal C and reject R are masses in kg. aF, aC and aR are their ash mass fractions, all on the same basis.',
        'F a betáplált szén, C a mosott szén, R a meddő tömege kg-ban. Az a-val jelölt hamutartalmak azonos alapon megadott tömegtörtek.',
      ),
      tex`R=F\frac{a_F-a_C}{a_R-a_C},\quad C=F-R`,
    ),
    producer: entry(
      t('Producer gas', 'Generátorgáz'),
      t(
        'm is coal mass in kg, w is carbon mass fraction, M is kg/kmol of carbon. Vm in Nm³/kmol, all volumes in Nm³. Air contains 21% O₂.',
        'm a szén tömege kg-ban, w az elemi szén tömegtörtje, M a szén moláris tömege kg/kmol-ban. Vm egysége Nm³/kmol, minden térfogat Nm³. A levegő 21% oxigént tartalmaz.',
      ),
      tex`V_{\rm CO}=\frac{mwV_m}{M},\quad V_{\rm air}=\frac{V_{\rm CO}}{2(0.21)}`,
      tex`V_{\rm gas}=V_{\rm CO}+0.79V_{\rm air}`,
    ),
    watergas: entry(
      t('Water gas', 'Vízgáz'),
      t(
        'm is coal in kg, w the carbon mass fraction and M the carbon molar mass in kg/kmol. nC in kmol and Vm in Nm³/kmol give V in Nm³ of CO + H₂.',
        'm a szén tömege kg-ban, w az elemi szén tömegtörtje, M annak moláris tömege kg/kmol-ban. nC kmol és Vm Nm³/kmol egységgel V a CO és H₂ együttes térfogata Nm³-ben.',
      ),
      tex`n_C=\frac{mw}{M},\qquad V=2n_C V_m`,
    ),
    mixedgas: entry(
      t('Steam per unit of air', 'Gőzigény levegőtérfogatra'),
      t(
        'q₁ is heat released per mol O₂ and q₂ heat needed per mol steam, both in kJ/mol. r is mol steam/mol O₂, M is kg/kmol water and Vm in Nm³/kmol. Result in kg/Nm³ air.',
        'q₁ az egy mol O₂-re jutó leadott hő, q₂ az egy mol vízgőzre jutó hőigény kJ/mol-ban. r a gőz/O₂ mólarány, M a víz moláris tömege kg/kmol, Vm Nm³/kmol. Az eredmény kg gőz/Nm³ levegő.',
      ),
      tex`r=\frac{q_1}{q_2},\qquad \frac{m_{\rm steam}}{V_{\rm air}}=\frac{0.21\,r M}{V_m}`,
    ),
    thrust: entry(
      t('Two-stream thrust', 'Kétáramú hajtómű tolóereje'),
      t(
        'Total, core (c) and bypass (b) mass flows in kg/s. B is bypass/core ratio. v₀ is flight speed and vc, vb are exit speeds in m/s. F in N, neglecting fuel and pressure thrust.',
        'A teljes, a belső (c) és a külső (b) tömegáram kg/s. B a külső és belső tömegáram aránya. v₀ a repülés, vc és vb a kilépés sebessége m/s-ban. F newtonban, a tüzelőanyag és nyomási tag nélkül.',
      ),
      tex`\dot m_c=\frac{\dot m}{1+B},\quad \dot m_b=B\dot m_c`,
      tex`F=\dot m_c(v_c-v_0)+\dot m_b(v_b-v_0)`,
    ),
  }
}

export const books = { en: formulaBook(false), hu: formulaBook(true) }

export function formulaKey(task: Exercise) {
  if (task.id === 'chem-retake-lime-magnesium') return 'limeMg'
  if (task.visual?.kind === 'formation')
    return task.id === 'chem-retake-methanol-h' || task.id === 'chem-retake-review-slide-3-propane'
      ? 'formationH'
      : 'formationG'
  if (task.visual?.kind === 'faraday') return 'electrolysis'
  return task.visual?.kind ?? ''
}
