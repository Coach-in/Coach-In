import { describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RequestCoachButton } from '../../src/app/catalog/_components/RequestCoachButton'
import type { Relationship } from '../../src/app/coaching/lib/relationships'

const res = (body: unknown, init: { ok?: boolean; status?: number } = {}) =>
  ({ ok: init.ok ?? true, status: init.status ?? 200, json: async () => body }) as Response

const rel = (status: Relationship['status']): Relationship => ({
  id: 'r1',
  status,
  createdAt: '2026-01-01',
  athlete: { id: 'a1', user: { id: 'ua', username: 'john' } },
  coach: { id: 'c1', user: { id: 'uc', username: 'jane' } },
})

const base = { coachId: 'c1', token: 'tok', existing: undefined, onSent: () => {} }

describe('RequestCoachButton', () => {
  test('renders nothing for coaches or while the session loads', () => {
    const { container, rerender } = render(<RequestCoachButton {...base} viewerRole="coach" />)
    expect(container.innerHTML).toBe('')
    rerender(<RequestCoachButton {...base} viewerRole={undefined} />)
    expect(container.innerHTML).toBe('')
  })

  test('guests get a login link', () => {
    render(<RequestCoachButton {...base} viewerRole="guest" token={null} />)
    expect(screen.getByRole('link').getAttribute('href')).toBe('/login')
  })

  test('shows the current status instead of a button', () => {
    const { rerender } = render(<RequestCoachButton {...base} viewerRole="athlete" existing={rel('pending')} />)
    expect(screen.getByText('Demande envoyée')).toBeDefined()
    rerender(<RequestCoachButton {...base} viewerRole="athlete" existing={rel('accepted')} />)
    expect(screen.getByText('Votre coach')).toBeDefined()
    expect(screen.queryByRole('button')).toBeNull()
  })

  test('sends the request with the athlete id from /athletes/me', async () => {
    const onSent = vi.fn()
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(res({ id: 'a1' }))
      .mockResolvedValueOnce(res(rel('pending')))
    render(<RequestCoachButton {...base} viewerRole="athlete" onSent={onSent} />)
    fireEvent.click(screen.getByRole('button', { name: 'Demander un coaching' }))
    await waitFor(() => expect(onSent).toHaveBeenCalledWith(rel('pending')))
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/athletes/me')
    expect(JSON.parse((fetchMock.mock.calls[1][1] as RequestInit).body as string)).toEqual({
      athleteId: 'a1',
      coachId: 'c1',
    })
  })

  test('shows a readable error on conflict', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(res({ id: 'a1' }))
      .mockResolvedValueOnce(res({ message: 'x' }, { ok: false, status: 409 }))
    render(<RequestCoachButton {...base} viewerRole="athlete" />)
    fireEvent.click(screen.getByRole('button'))
    expect((await screen.findByRole('alert')).textContent).toMatch(/déjà/)
  })

  test('offers to resend after a refusal', () => {
    render(<RequestCoachButton {...base} viewerRole="athlete" existing={rel('refused')} />)
    expect(screen.getByRole('button', { name: 'Renvoyer une demande' })).toBeDefined()
  })
})
