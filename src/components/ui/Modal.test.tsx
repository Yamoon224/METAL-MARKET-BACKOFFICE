import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal } from './Modal'

describe('Modal', () => {
  it('renders nothing visible when closed', () => {
    render(
      <Modal open={false} onClose={vi.fn()} title="Nouveau produit">
        Contenu
      </Modal>,
    )

    expect(screen.queryByText('Contenu')).not.toBeInTheDocument()
  })

  it('renders the title and children when open', () => {
    render(
      <Modal open onClose={vi.fn()} title="Nouveau produit">
        Contenu
      </Modal>,
    )

    expect(screen.getByRole('heading', { name: 'Nouveau produit' })).toBeInTheDocument()
    expect(screen.getByText('Contenu')).toBeInTheDocument()
  })

  it('calls onClose when the close button is clicked', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(
      <Modal open onClose={onClose} title="Nouveau produit">
        Contenu
      </Modal>,
    )

    await user.click(screen.getByRole('button', { name: /fermer/i }))

    expect(onClose).toHaveBeenCalled()
  })

  it('renders the footer when provided', () => {
    render(
      <Modal open onClose={vi.fn()} title="Nouveau produit" footer={<button type="button">Enregistrer</button>}>
        Contenu
      </Modal>,
    )

    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeInTheDocument()
  })
})
