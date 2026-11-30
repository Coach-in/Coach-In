import { afterEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }))

import AdminPage from '../src/app/adminboard/page'

const res = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body }) as Response

function mockApi(listStatus = 200) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.endsWith('/api/auth/set-token')) return init?.method === 'DELETE' ? res({ ok: true }) : res({ token: 'tok' })
    if (url.endsWith('/coach-documents')) return res([], listStatus === 200, listStatus)
    return res({})
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  push.mockClear()
})

describe('Admin board', () => {
  test('sends the admin token when listing documents', async () => {
    const fetchMock = mockApi()
    render(<AdminPage />)
    await screen.findByText("Aucun document en attente. Tout est à jour.")
    const call = fetchMock.mock.calls.find(([u]) => String(u).endsWith('/coach-documents'))!
    expect((call[1]?.headers as Record<string, string>).Authorization).toBe('Bearer tok')
  })

  test('explains when the account is not an admin', async () => {
    mockApi(403)
    render(<AdminPage />)
    expect(await screen.findByText(/Accès réservé aux administrateurs/)).toBeTruthy()
  })

  test('logout clears the cookie and goes to login, even on the error screen', async () => {
    const fetchMock = mockApi(403)
    render(<AdminPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Se déconnecter' }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/login'))
    expect(fetchMock.mock.calls.some(([u, i]) => String(u).endsWith('/api/auth/set-token') && i?.method === 'DELETE')).toBe(true)
  })
})
