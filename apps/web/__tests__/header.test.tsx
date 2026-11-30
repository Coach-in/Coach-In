import { afterEach, describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

let pathname = '/login'
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))
vi.mock('@/app/components/NotificationsModal', () => ({ default: () => null }))

import Header from '../src/app/header/Header'

const res = (body: unknown, ok = true) => ({ ok, json: async () => body }) as Response

// `session.authenticated` can be flipped between renders to simulate a login or logout
function mockApi(session: { authenticated: boolean }) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.endsWith('/api/auth/set-token')) {
      return res({ authenticated: session.authenticated, token: session.authenticated ? 'tok' : null })
    }
    if (url.endsWith('/users/me')) return res({ role: 'coach', username: 'jane' })
    return res([])
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  pathname = '/login'
})

describe('Header auth state', () => {
  test('shows Connexion and no logout button when logged out', async () => {
    mockApi({ authenticated: false })
    render(<Header />)
    expect(await screen.findByText('Connexion')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Déconnexion' })).toBeNull()
  })

  test('has no logout button even when logged in', async () => {
    mockApi({ authenticated: true })
    render(<Header />)
    expect(await screen.findByText('Profil coach')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Déconnexion' })).toBeNull()
  })

  test('switches to the connected state after navigating, without a refresh', async () => {
    const session = { authenticated: false }
    mockApi(session)
    const { rerender } = render(<Header />)
    expect(await screen.findByText('Connexion')).toBeTruthy()

    session.authenticated = true // login or signup done on the page
    pathname = '/profilcoach'
    rerender(<Header />)
    expect(await screen.findByText('Profil coach')).toBeTruthy()
    expect(screen.queryByText('Connexion')).toBeNull()
  })

  test('goes back to logged out when the session disappears', async () => {
    const session = { authenticated: true }
    pathname = '/profilcoach'
    mockApi(session)
    const { rerender } = render(<Header />)
    expect(await screen.findByText('Profil coach')).toBeTruthy()

    session.authenticated = false // logout from the coach profile page
    pathname = '/login'
    rerender(<Header />)
    expect(await screen.findByText('Connexion')).toBeTruthy()
  })
})
