import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { createTestQueryWrapper } from '@/test/queryClientWrapper'
import { SettingsForm } from './SettingsForm'
import * as api from './api'

vi.mock('./api', () => ({
  fetchSettings: vi.fn(),
  updateSettings: vi.fn(),
}))

describe('SettingsForm', () => {
  beforeEach(() => {
    vi.mocked(api.fetchSettings).mockReset()
    vi.mocked(api.updateSettings).mockReset()
  })

  it('pre-fills the fields from the loaded settings', async () => {
    vi.mocked(api.fetchSettings).mockResolvedValueOnce({
      phone: '0707209779',
      whatsapp_number: '2250707209779',
      address: "Abidjan, Côte d'Ivoire",
      opening_hours: 'Lun - Sam, 8h - 18h',
    })

    const { Wrapper } = createTestQueryWrapper()
    render(<SettingsForm />, { wrapper: Wrapper })

    expect(await screen.findByLabelText(/téléphone/i)).toHaveValue('0707209779')
    expect(screen.getByLabelText(/whatsapp/i)).toHaveValue('2250707209779')
    expect(screen.getByLabelText(/adresse/i)).toHaveValue("Abidjan, Côte d'Ivoire")
    expect(screen.getByLabelText(/horaires/i)).toHaveValue('Lun - Sam, 8h - 18h')
  })

  it('submits only the changed values and shows a success message', async () => {
    vi.mocked(api.fetchSettings).mockResolvedValueOnce({
      phone: '0707209779',
      whatsapp_number: '2250707209779',
      address: "Abidjan, Côte d'Ivoire",
      opening_hours: 'Lun - Sam, 8h - 18h',
    })
    vi.mocked(api.updateSettings).mockResolvedValueOnce({
      phone: '0707209779',
      whatsapp_number: '2250000000',
      address: "Abidjan, Côte d'Ivoire",
      opening_hours: 'Lun - Sam, 8h - 18h',
    })

    const { Wrapper } = createTestQueryWrapper()
    const user = userEvent.setup()
    render(<SettingsForm />, { wrapper: Wrapper })

    const whatsappInput = await screen.findByLabelText(/whatsapp/i)
    await user.clear(whatsappInput)
    await user.type(whatsappInput, '2250000000')
    await user.click(screen.getByRole('button', { name: /enregistrer/i }))

    await waitFor(() => {
      expect(api.updateSettings).toHaveBeenCalledWith({
        phone: '0707209779',
        whatsapp_number: '2250000000',
        address: "Abidjan, Côte d'Ivoire",
        opening_hours: 'Lun - Sam, 8h - 18h',
      })
    })

    expect(await screen.findByText('Paramètres enregistrés.')).toBeInTheDocument()
  })

  it('shows a field error returned by a 422 response', async () => {
    vi.mocked(api.fetchSettings).mockResolvedValueOnce({ phone: '0707209779' })
    vi.mocked(api.updateSettings).mockRejectedValueOnce(
      new ApiError(422, {
        message: 'Erreur de validation.',
        errors: { phone: ['Le téléphone est invalide.'] },
      }),
    )

    const { Wrapper } = createTestQueryWrapper()
    const user = userEvent.setup()
    render(<SettingsForm />, { wrapper: Wrapper })

    await screen.findByLabelText(/téléphone/i)
    await user.click(screen.getByRole('button', { name: /enregistrer/i }))

    expect(await screen.findByText('Le téléphone est invalide.')).toBeInTheDocument()
  })
})
