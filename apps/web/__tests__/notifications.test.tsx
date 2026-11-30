import { afterEach, describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import NotificationsModal from '../src/app/components/NotificationsModal'

const res = (body: unknown) => ({ ok: true, json: async () => body }) as Response

afterEach(() => vi.restoreAllMocks())

describe('NotificationsModal', () => {
  test('renders a system notification that has no sender', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      String(input).endsWith('/api/auth/set-token')
        ? res({ authenticated: true, token: 'tok' })
        : res([
            {
              id: 'n1',
              message: 'Votre diplôme a été validé',
              status: 'unseen',
              sentAt: '2026-11-30T09:42:25.882Z',
              link: null,
              sender: null,
              receiver: { id: 'u1', username: 'jane', email: 'j@x.fr', role: 'coach' },
            },
          ]),
    )
    render(<NotificationsModal isOpen onClose={() => {}} />)
    expect(await screen.findByText('Votre diplôme a été validé')).toBeTruthy()
  })
})
