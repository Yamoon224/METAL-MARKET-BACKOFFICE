import { uuid } from '@/test/uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { createTestQueryWrapper } from '@/test/queryClientWrapper'
import { BannersAdmin } from './BannersAdmin'
import * as api from './api'
import type { Banner } from './types'

vi.mock('./api', () => ({
  fetchBanners: vi.fn(),
  createBanner: vi.fn(),
  updateBanner: vi.fn(),
  deleteBanner: vi.fn(),
}))

const BANNER: Banner = {
  id: uuid(1),
  title: 'Fer à béton',
  subtitle: 'Jusqu’à -15%',
  discount_label: '-15%',
  image_path: null,
  cta_label: 'Voir',
  cta_link: '/produits',
  sort_order: 0,
  is_active: true,
}

function renderWithClient() {
  const { Wrapper } = createTestQueryWrapper()
  return render(<BannersAdmin />, { wrapper: Wrapper })
}

describe('BannersAdmin', () => {
  beforeEach(() => {
    vi.mocked(api.fetchBanners).mockReset().mockResolvedValue([BANNER])
    vi.mocked(api.createBanner).mockReset()
    vi.mocked(api.updateBanner).mockReset()
    vi.mocked(api.deleteBanner).mockReset()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('lists existing banners', async () => {
    renderWithClient()

    expect(await screen.findByText('Fer à béton')).toBeInTheDocument()
    expect(screen.getByText('-15%')).toBeInTheDocument()
  })

  it('creates a banner with the typed values', async () => {
    vi.mocked(api.createBanner).mockResolvedValue({ ...BANNER, id: uuid(2), title: 'Nouvelle bannière' })
    const user = userEvent.setup()
    renderWithClient()

    await screen.findByText('Fer à béton')
    await user.click(screen.getByRole('button', { name: /nouvelle bannière/i }))

    await user.type(screen.getByLabelText('Titre'), 'Promo tôles')
    await user.type(screen.getByLabelText('Sous-titre'), 'Jusqu’à -18%')

    await user.click(screen.getByRole('button', { name: /^enregistrer$/i }))

    await waitFor(() => {
      expect(api.createBanner).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Promo tôles', subtitle: 'Jusqu’à -18%' }),
      )
    })
  })

  it('shows a 422 field error from the server', async () => {
    vi.mocked(api.createBanner).mockRejectedValue(
      new ApiError(422, { message: 'Erreur de validation.', errors: { title: ['Le titre est requis.'] } }),
    )
    const user = userEvent.setup()
    renderWithClient()

    await screen.findByText('Fer à béton')
    await user.click(screen.getByRole('button', { name: /nouvelle bannière/i }))
    await user.click(screen.getByRole('button', { name: /^enregistrer$/i }))

    expect(await screen.findByText('Le titre est requis.')).toBeInTheDocument()
  })

  it('deletes a banner after confirmation', async () => {
    vi.mocked(api.deleteBanner).mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderWithClient()

    const row = (await screen.findByText('Fer à béton')).closest('tr')!
    await user.click(within(row).getByRole('button', { name: /supprimer/i }))

    await waitFor(() => {
      expect(vi.mocked(api.deleteBanner).mock.calls[0]?.[0]).toBe(uuid(1))
    })
  })
})
