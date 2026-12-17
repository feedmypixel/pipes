import { render } from 'vitest-browser-svelte'
import ChangeRow from './ChangeRow.svelte'
import { coverWithStickyHeader, elementAtCentreOf } from './stacking-test-support'
import type { Change } from '../../providers/types'

function change(overrides: Partial<Change> = {}): Change {
  return {
    number: 42,
    title: 'Add widget',
    headRef: 'feature/widget',
    headSha: 'def456',
    status: 'running',
    updatedAt: '2026-06-01T10:00:00Z',
    webUrl: 'https://example.test/pull/42',
    isDraft: false,
    isBot: false,
    attribution: { login: 'me' },
    ...overrides
  }
}

describe('ChangeRow', () => {
  test('shows the number, title and head branch, linking to the PR/MR', async () => {
    const screen = await render(ChangeRow, { props: { change: change() } })
    const link = screen.container.querySelector('a.r-link') as HTMLAnchorElement
    expect(link.href).toBe('https://example.test/pull/42')
    expect(screen.container.querySelector('.number')?.textContent).toBe('#42')
    expect(screen.container.querySelector('.name')?.textContent).toBe('Add widget')
    expect(screen.container.querySelector('.branch-name')?.textContent).toBe('feature/widget')
  })

  test('accessible name carries number, title, branch and polished status', async () => {
    const screen = await render(ChangeRow, { props: { change: change({ status: 'success' }) } })
    expect(screen.container.querySelector('a.r-link')?.getAttribute('aria-label')).toBe(
      '#42 Add widget on feature/widget, passed'
    )
  })

  test('no pipelines: ring, plain row, announced, no run time, author kept', async () => {
    const screen = await render(ChangeRow, {
      props: { change: change({ status: null, updatedAt: undefined }) }
    })
    expect(screen.container.querySelector('.row')?.getAttribute('data-status')).toBe('none')
    expect(screen.container.querySelector('.status.none')).not.toBeNull()
    expect(screen.container.querySelector('a.r-link')?.getAttribute('aria-label')).toBe(
      '#42 Add widget on feature/widget, no pipelines'
    )
    expect(screen.container.querySelector('.meta-end time')).toBeNull()
    expect(screen.container.querySelector('.meta-end .avatar')).not.toBeNull()
  })

  test('drafts are dimmed and announced', async () => {
    const screen = await render(ChangeRow, { props: { change: change({ isDraft: true }) } })
    expect(screen.container.querySelector('.row')?.classList.contains('draft')).toBe(true)
    expect(screen.container.querySelector('a.r-link')?.getAttribute('aria-label')).toContain(
      ', draft'
    )
  })

  test('shows the author for the opener', async () => {
    const screen = await render(ChangeRow, {
      props: {
        change: change({ attribution: { login: 'sam', profileUrl: 'https://github.com/sam' } })
      }
    })
    expect(screen.container.querySelector('a.author')?.getAttribute('href')).toBe(
      'https://github.com/sam'
    )
  })

  test('author avatar stays below a sticky header overlapping it', async () => {
    const screen = await render(ChangeRow, { props: { change: change() } })
    const header = coverWithStickyHeader(screen.container)
    expect(elementAtCentreOf(screen.container.querySelector('.avatar'))).toBe(header)
  })
})
