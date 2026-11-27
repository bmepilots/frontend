// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Formula, MathText } from './MathText'
import { ChemistryCalculationVisual } from './ChemistryCalculationVisual'

afterEach(cleanup)

it('renders fractions, powers, units and accessible MathML while keeping prose escaped', () => {
  const { container } = render(
    <p>
      <MathText>{String.raw`Use \(m=\frac{ItM}{nF}\), then \(10^3\ \mathrm{kg}\). <img src=x onerror=alert(1)>`}</MathText>
    </p>,
  )
  expect(container.querySelectorAll('math')).toHaveLength(2)
  expect(container.querySelector('mfrac')).not.toBeNull()
  expect(container.querySelector('msup')).not.toBeNull()
  expect(container.querySelector('img')).toBeNull()
  expect(container.textContent).toContain('<img src=x onerror=alert(1)>')
})

it('keeps unsupported math readable and prevents trusted HTML and URL commands', () => {
  const { container } = render(
    <>
      <Formula tex={String.raw`\notARealCommand{a}`} />
      <Formula tex={String.raw`\href{javascript:alert(1)}{click}`} />
      <Formula tex={String.raw`\htmlClass{injected}{x}`} />
    </>,
  )
  expect(screen.getAllByLabelText('Formula in text notation').length).toBeGreaterThan(0)
  expect(container.querySelector('a')).toBeNull()
  expect(container.querySelector('.injected')).toBeNull()
})

it('gives every new calculation diagram an accessible label without a numerical answer', () => {
  for (const kind of ['gas-pressure', 'boiler', 'excess-air', 'equilibrium', 'pipe', 'coal-wash']) {
    const { container, unmount } = render(<ChemistryCalculationVisual kind={kind} />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toBeTruthy()
    expect(container.textContent).not.toMatch(/526\.99|92900|12\.729|9\.964/)
    unmount()
  }
})
