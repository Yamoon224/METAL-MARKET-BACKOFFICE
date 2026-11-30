import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { MultiImageField } from './MultiImageField'
import * as api from './api'

vi.mock('./api', () => ({ uploadImage: vi.fn() }))

const png = (name: string) => new File(['x'], name, { type: 'image/png' })

describe('MultiImageField', () => {
  beforeEach(() => {
    vi.mocked(api.uploadImage).mockReset()
  })

  it('uploads several files and appends their URLs in order', async () => {
    vi.mocked(api.uploadImage)
      .mockResolvedValueOnce({ path: 'a', url: 'http://x/a.png' })
      .mockResolvedValueOnce({ path: 'b', url: 'http://x/b.png' })
    const onChange = vi.fn()
    render(<MultiImageField value={['http://x/0.png']} onChange={onChange} />)

    await userEvent.upload(screen.getByLabelText('Téléverser des images'), [png('a.png'), png('b.png')])

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(['http://x/0.png', 'http://x/a.png', 'http://x/b.png']))
  })

  it('keeps the files that worked and reports the one that failed', async () => {
    vi.mocked(api.uploadImage)
      .mockResolvedValueOnce({ path: 'a', url: 'http://x/a.png' })
      .mockRejectedValueOnce(new ApiError(422, { message: 'Invalide', errors: { image: ['Image invalide.'] } }))
    const onChange = vi.fn()
    render(<MultiImageField value={[]} onChange={onChange} />)

    await userEvent.upload(screen.getByLabelText('Téléverser des images'), [png('a.png'), png('b.png')])

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(['http://x/a.png']))
    expect(await screen.findByRole('alert')).toHaveTextContent('b.png : Image invalide.')
  })

  it('rejects an unsupported file client-side without calling the API', async () => {
    const user = userEvent.setup({ applyAccept: false })
    render(<MultiImageField value={[]} onChange={vi.fn()} />)

    await user.upload(screen.getByLabelText('Téléverser des images'), new File(['x'], 'a.gif', { type: 'image/gif' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/format non supporté/i)
    expect(api.uploadImage).not.toHaveBeenCalled()
  })

  it('marks the first image as the cover and lets another one take its place', async () => {
    const onChange = vi.fn()
    render(<MultiImageField value={['http://x/a.png', 'http://x/b.png', 'http://x/c.png']} onChange={onChange} />)

    expect(screen.getByText('Couverture')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Définir l’image 3 comme principale' }))

    expect(onChange).toHaveBeenCalledWith(['http://x/c.png', 'http://x/a.png', 'http://x/b.png'])
  })

  it('removes an image', async () => {
    const onChange = vi.fn()
    render(<MultiImageField value={['http://x/a.png', 'http://x/b.png']} onChange={onChange} />)

    await userEvent.click(screen.getByRole('button', { name: 'Retirer l’image 1' }))

    expect(onChange).toHaveBeenCalledWith(['http://x/b.png'])
  })

  it('adds a pasted URL, ignoring duplicates', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    const { rerender } = render(<MultiImageField value={['http://x/a.png']} onChange={onChange} />)

    await user.type(screen.getByLabelText('URL de l’image'), 'http://x/b.png')
    await user.click(screen.getByRole('button', { name: 'Ajouter' }))
    expect(onChange).toHaveBeenLastCalledWith(['http://x/a.png', 'http://x/b.png'])

    onChange.mockClear()
    rerender(<MultiImageField value={['http://x/a.png']} onChange={onChange} />)
    await user.type(screen.getByLabelText('URL de l’image'), 'http://x/a.png')
    await user.click(screen.getByRole('button', { name: 'Ajouter' }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('stops accepting images at the limit', () => {
    render(<MultiImageField value={['http://x/a.png', 'http://x/b.png']} onChange={vi.fn()} max={2} />)

    expect(screen.getByLabelText('Téléverser des images')).toBeDisabled()
    expect(screen.getByText(/2 \/ 2 images/)).toBeInTheDocument()
  })
})
