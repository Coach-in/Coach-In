import { afterEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }))

import ProfilCoachPage from '../src/app/profilcoach/page'

const res = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body }) as Response

const coach = (isApproved: boolean) => ({
  id: 'coach-1',
  specialty: 'Yoga',
  bio: 'Ma bio de coach',
  isApproved,
  tags: [{ id: 't1', name: 'Yoga', category: { id: 'c1', name: 'Sport' } }],
  user: { id: 'u1', username: 'jane', email: 'j@x.fr' },
})

const TAGS = [
  { id: 't1', name: 'Yoga', category: { id: 'c1', name: 'Sport' } },
  { id: 't2', name: 'Pilates', category: { id: 'c1', name: 'Sport' } },
]

const RELATIONSHIPS = [
  {
    id: 'r1',
    status: 'accepted',
    createdAt: '2026-01-01',
    athlete: { id: 'a1', goals: 'Courir', user: { id: 'ua', username: 'john' } },
    coach: { id: 'coach-1', user: { id: 'u1', username: 'jane' } },
  },
  {
    id: 'r2',
    status: 'pending',
    createdAt: '2026-01-02',
    athlete: { id: 'a2', user: { id: 'ub', username: 'mary' } },
    coach: { id: 'coach-1', user: { id: 'u1', username: 'jane' } },
  },
]

function mockApi(role: string, isApproved: boolean, extra: Record<string, Response> = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.endsWith('/api/auth/set-token')) return init?.method === 'DELETE' ? res({ ok: true }) : res({ authenticated: true, token: 'tok' })
    if (url.endsWith('/users/me')) return res({ role, username: 'jane' })
    if (url.endsWith('/coachs/me')) return res(coach(isApproved))
    if (url.endsWith('/relationships')) return res(RELATIONSHIPS)
    if (url.endsWith('/tags')) return res(TAGS)
    const key = Object.keys(extra).find((suffix) => url.endsWith(suffix))
    return key ? extra[key] : res({})
  })
}

const sent = (fetchMock: ReturnType<typeof mockApi>, suffix: string, method: string) =>
  fetchMock.mock.calls.find(([u, i]) => String(u).endsWith(suffix) && i?.method === method)

afterEach(() => {
  vi.restoreAllMocks()
  push.mockClear()
})

describe('Coach profile page', () => {
  test('an unapproved coach sees the waiting banner, the status and the upload form', async () => {
    mockApi('coach', false)
    render(<ProfilCoachPage />)
    expect(await screen.findByText(/Votre compte est en attente de validation/)).toBeTruthy()
    expect(screen.getAllByText('En attente de validation').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Envoyer le document' })).toBeTruthy()
    // No athletes tab before validation
    expect(screen.queryByRole('tab', { name: 'Mes athlètes' })).toBeNull()
  })

  test('an approved coach sees the validated status, no upload form and the athletes tab', async () => {
    mockApi('coach', true)
    render(<ProfilCoachPage />)
    expect(await screen.findByText('Diplôme validé')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Envoyer le document' })).toBeNull()
    expect(screen.getByRole('tab', { name: 'Mes athlètes' })).toBeTruthy()
    expect(screen.getByText('Ma bio de coach')).toBeTruthy()
  })

  test('the hero counts accepted athletes and pending requests', async () => {
    mockApi('coach', true)
    render(<ProfilCoachPage />)
    await screen.findByText('Diplôme validé')
    await waitFor(() => expect(screen.getByText('Athlètes').previousElementSibling?.textContent).toBe('1'))
    expect(screen.getByText('Demandes').previousElementSibling?.textContent).toBe('1')
  })

  test('the athletes tab links to each conversation', async () => {
    mockApi('coach', true)
    render(<ProfilCoachPage />)
    fireEvent.click(await screen.findByRole('tab', { name: 'Mes athlètes' }))
    expect(await screen.findByText('@john')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Message' }).getAttribute('href')).toBe('/messages?relationship=r1')
  })

  test('can log out whether approved or not', async () => {
    for (const approved of [false, true]) {
      const fetchMock = mockApi('coach', approved)
      const { unmount } = render(<ProfilCoachPage />)
      fireEvent.click(await screen.findByRole('button', { name: 'Se déconnecter' }))
      await waitFor(() => expect(push).toHaveBeenCalledWith('/login'))
      expect(sent(fetchMock, '/api/auth/set-token', 'DELETE')).toBeTruthy()
      push.mockClear()
      unmount()
      vi.restoreAllMocks()
    }
  })

  test('athletes are turned away', async () => {
    mockApi('athlete', false)
    render(<ProfilCoachPage />)
    expect(await screen.findByText('Espace réservé')).toBeTruthy()
  })

  test('uploads the document with the bearer token', async () => {
    const fetchMock = mockApi('coach', false)
    render(<ProfilCoachPage />)
    await screen.findByText(/Votre compte est en attente de validation/)
    fireEvent.change(screen.getByLabelText('Justificatif de diplôme'), {
      target: { files: [new File(['x'], 'd.pdf', { type: 'application/pdf' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer le document' }))
    await waitFor(() => expect(screen.getByText(/Document envoyé/)).toBeTruthy())
    const call = sent(fetchMock, '/coach-documents/upload/coach-1', 'POST')!
    expect((call[1]?.headers as Record<string, string>).Authorization).toBe('Bearer tok')
  })

  describe('editing', () => {
    test('saves specialty, presentation and tags to the coach endpoint', async () => {
      const fetchMock = mockApi('coach', true)
      render(<ProfilCoachPage />)
      fireEvent.click(await screen.findByRole('tab', { name: 'Modifier' }))
      fireEvent.change(screen.getByLabelText('Spécialité'), { target: { value: 'Pilates' } })
      fireEvent.change(screen.getByLabelText('Présentation'), { target: { value: 'Nouvelle bio' } })
      fireEvent.click(await screen.findByRole('button', { name: 'Pilates' }))
      fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le profil' }))
      await waitFor(() => expect(sent(fetchMock, '/coachs/coach-1', 'PATCH')).toBeTruthy())
      expect(JSON.parse(sent(fetchMock, '/coachs/coach-1', 'PATCH')![1]!.body as string)).toEqual({
        specialty: 'Pilates',
        bio: 'Nouvelle bio',
        tagNames: ['Yoga', 'Pilates'],
      })
      expect(await screen.findByText('Profil enregistré.')).toBeTruthy()
    })

    test('an unapproved coach can edit the profile too', async () => {
      mockApi('coach', false)
      render(<ProfilCoachPage />)
      fireEvent.click(await screen.findByRole('tab', { name: 'Modifier' }))
      expect(screen.getByRole('button', { name: 'Enregistrer le profil' })).toBeTruthy()
    })

    test('saves the account and adds the password only when typed', async () => {
      const fetchMock = mockApi('coach', true)
      render(<ProfilCoachPage />)
      fireEvent.click(await screen.findByRole('tab', { name: 'Modifier' }))
      fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: 'new@x.fr' } })
      fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), { target: { value: 'longenough1' } })
      fireEvent.change(screen.getByLabelText('Confirmation'), { target: { value: 'longenough1' } })
      fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le compte' }))
      await waitFor(() => expect(sent(fetchMock, '/users/u1', 'PATCH')).toBeTruthy())
      expect(JSON.parse(sent(fetchMock, '/users/u1', 'PATCH')![1]!.body as string)).toEqual({
        username: 'jane',
        email: 'new@x.fr',
        password: 'longenough1',
      })
    })

    test('shows an error when the profile cannot be saved', async () => {
      mockApi('coach', true, { '/coachs/coach-1': res({ message: 'no' }, false, 500) })
      render(<ProfilCoachPage />)
      fireEvent.click(await screen.findByRole('tab', { name: 'Modifier' }))
      fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le profil' }))
      expect(await screen.findByText("Impossible d'enregistrer votre profil coach.")).toBeTruthy()
    })
  })
})
