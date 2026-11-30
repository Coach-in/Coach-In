import { describe, expect, test, vi } from 'vitest'
import { ApiError } from '../../src/app/programation/lib/api'
import {
  answerErrorMessage,
  counterpart,
  groupByStatus,
  initials,
  isRelationshipEvent,
  Relationship,
  relationshipByCoach,
  relationshipsApi,
  sendErrorMessage,
} from '../../src/app/coaching/lib/relationships'

const rel = (id: string, status: Relationship['status'], createdAt: string, coachId = 'c1'): Relationship => ({
  id,
  status,
  createdAt,
  athlete: { id: 'a1', user: { id: 'ua', username: 'john_athlete' } },
  coach: { id: coachId, user: { id: 'uc', username: 'jane_coach' } },
})

const res = (body: unknown, init: { ok?: boolean; status?: number } = {}) =>
  ({ ok: init.ok ?? true, status: init.status ?? 200, json: async () => body }) as Response

describe('relationshipsApi', () => {
  test('send posts athleteId and coachId as JSON with the bearer token', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(res(rel('r1', 'pending', '2026-01-01')))
    await relationshipsApi.send('tok', 'a1', 'c1')
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('http://api.test/relationships')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ athleteId: 'a1', coachId: 'c1' })
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok')
  })

  test('accept and refuse hit the right routes and encode the id', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(res({}))
    await relationshipsApi.accept('tok', 'r1')
    await relationshipsApi.refuse('tok', '../x')
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/relationships/r1/accept')
    expect(fetchMock.mock.calls[1][0]).toBe('http://api.test/relationships/..%2Fx/refuse')
  })

  test('streamTicket is a POST', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(res({ ticket: 't', expiresIn: 60 }))
    expect(await relationshipsApi.streamTicket('tok')).toEqual({ ticket: 't', expiresIn: 60 })
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/notifications/stream-ticket')
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('POST')
  })

  test('API errors surface as ApiError with the status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(res({ message: 'exists' }, { ok: false, status: 409 }))
    await expect(relationshipsApi.send('tok', 'a1', 'c1')).rejects.toMatchObject({ status: 409 })
  })
})

describe('error messages', () => {
  test('send errors map known statuses', () => {
    expect(sendErrorMessage(new ApiError(409, ''))).toMatch(/déjà/)
    expect(sendErrorMessage(new ApiError(400, ''))).toMatch(/vérifié/)
    expect(sendErrorMessage(new Error('network'))).toMatch(/Réessayez/)
  })

  test('answer errors map known statuses', () => {
    expect(answerErrorMessage(new ApiError(409, ''))).toMatch(/déjà reçu/)
    expect(answerErrorMessage(new ApiError(403, ''))).toMatch(/coach concerné/)
    expect(answerErrorMessage(undefined)).toMatch(/Réessayez/)
  })
})

describe('helpers', () => {
  test('groupByStatus splits and sorts newest first', () => {
    const groups = groupByStatus([
      rel('old', 'pending', '2026-01-01'),
      rel('new', 'pending', '2026-03-01'),
      rel('acc', 'accepted', '2026-02-01'),
    ])
    expect(groups.pending.map((r) => r.id)).toEqual(['new', 'old'])
    expect(groups.accepted.map((r) => r.id)).toEqual(['acc'])
    expect(groups.refused).toEqual([])
  })

  test('relationshipByCoach prefers an active relationship over a newer refusal', () => {
    const map = relationshipByCoach([
      rel('refused-new', 'refused', '2026-03-01'),
      rel('pending-old', 'pending', '2026-01-01'),
      rel('other', 'refused', '2026-01-01', 'c2'),
    ])
    expect(map.get('c1')?.id).toBe('pending-old')
    expect(map.get('c2')?.id).toBe('other')
  })

  test('counterpart returns the other side', () => {
    const r = rel('r', 'accepted', '2026-01-01')
    expect(counterpart(r, 'coach').id).toBe('a1')
    expect(counterpart(r, 'athlete').id).toBe('c1')
  })

  test('isRelationshipEvent only matches relationship.* types', () => {
    expect(isRelationshipEvent({ id: '1', type: 'relationship.accepted' })).toBe(true)
    expect(isRelationshipEvent({ id: '1', type: 'coach.approved' })).toBe(false)
  })

  test('initials handles separators and empty names', () => {
    expect(initials('john_athlete')).toBe('JA')
    expect(initials('Jane Doe Smith')).toBe('JD')
    expect(initials('')).toBe('?')
    expect(initials(null)).toBe('?')
  })
})
