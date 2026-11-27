import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { ImageUploadField } from './ImageUploadField'
import * as api from './api'

vi.mock('./api', () => ({ uploadImage: vi.fn() }))

const png = () => new File(['x'], 'photo.png', { type: 'image/png' })

describe('ImageUploadField', () => {
  beforeEach(() => {
    vi.mocked(api.uploadImage).mockReset()
  })

  it('uploads the chosen file and reports the returned URL', async () => {
    vi.mocked(api.uploadImage).mockResolvedValueOnce({ path: 'images/a.png', url: 'http://x/storage/images/a.png' })
    const onChange = vi.fn()
    render(<ImageUploadField value="" onChange={onChange} />)

    await userEvent.upload(screen.getByLabelText('Téléverser une image'), png())

    await waitFor(() => expect(onChange).toHaveBeenCalledWith('http://x/storage/images/a.png'))
  })

  it('shows the server validation message on failure and does not change the value', async () => {
    vi.mocked(api.uploadImage).mockRejectedValueOnce(
      new ApiError(422, { message: 'Invalide', errors: { image: ['Image invalide.'] } }),
    )
    const onChange = vi.fn()
    render(<ImageUploadField value="" onChange={onChange} />)

    await userEvent.upload(screen.getByLabelText('Téléverser une image'), png())

    expect(await screen.findByRole('alert')).toHaveTextContent('Image invalide.')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('rejects an unsupported file type client-side without calling the API', async () => {
    const user = userEvent.setup({ applyAccept: false })
    render(<ImageUploadField value="" onChange={vi.fn()} />)

    await user.upload(screen.getByLabelText('Téléverser une image'), new File(['x'], 'a.gif', { type: 'image/gif' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/format non supporté/i)
    expect(api.uploadImage).not.toHaveBeenCalled()
  })

  it('shows a preview and clears the value with "Retirer"', async () => {
    const onChange = vi.fn()
    render(<ImageUploadField value="http://x/a.png" onChange={onChange} />)

    expect(screen.getByAltText('Aperçu')).toHaveAttribute('src', 'http://x/a.png')
    await userEvent.click(screen.getByRole('button', { name: 'Retirer' }))

    expect(onChange).toHaveBeenCalledWith('')
  })

  it('lets staff paste a URL manually', async () => {
    const onChange = vi.fn()
    render(<ImageUploadField value="" onChange={onChange} />)

    await userEvent.type(screen.getByLabelText('URL de l’image'), 'h')

    expect(onChange).toHaveBeenCalledWith('h')
  })
})
