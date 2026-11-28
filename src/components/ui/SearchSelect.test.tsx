import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchSelect } from './SearchSelect'

const OPTIONS = [
  { value: 'a', label: 'Administrateur' },
  { value: 'b', label: 'Gérant' },
  { value: 'c', label: 'Éditeur' },
]

describe('SearchSelect', () => {
  it('shows the placeholder when nothing is selected and the label otherwise', () => {
    const { rerender } = render(<SearchSelect aria-label="Rôle" value="" onChange={() => {}} options={OPTIONS} placeholder="Choisir un rôle" />)

    expect(screen.getByRole('combobox', { name: 'Rôle' })).toHaveTextContent('Choisir un rôle')

    rerender(<SearchSelect aria-label="Rôle" value="b" onChange={() => {}} options={OPTIONS} />)
    expect(screen.getByRole('combobox', { name: 'Rôle' })).toHaveTextContent('Gérant')
  })

  it('filters the options with the search field, ignoring accents and case', async () => {
    const user = userEvent.setup()
    render(<SearchSelect aria-label="Rôle" value="" onChange={() => {}} options={OPTIONS} />)

    await user.click(screen.getByRole('combobox'))
    await user.type(screen.getByRole('searchbox'), 'gerant')

    const options = within(screen.getByRole('listbox')).getAllByRole('option')
    expect(options).toHaveLength(1)
    expect(options[0]).toHaveTextContent('Gérant')
  })

  it('shows an empty message when nothing matches', async () => {
    const user = userEvent.setup()
    render(<SearchSelect aria-label="Rôle" value="" onChange={() => {}} options={OPTIONS} />)

    await user.click(screen.getByRole('combobox'))
    await user.type(screen.getByRole('searchbox'), 'zzz')

    expect(screen.getByText('Aucun résultat')).toBeInTheDocument()
  })

  it('selects an option with a click and closes the list', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SearchSelect aria-label="Rôle" value="" onChange={onChange} options={OPTIONS} />)

    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('option', { name: 'Éditeur' }))

    expect(onChange).toHaveBeenCalledWith('c')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('supports keyboard selection and Escape', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SearchSelect aria-label="Rôle" value="" onChange={onChange} options={OPTIONS} />)

    await user.click(screen.getByRole('combobox'))
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenCalledWith('b')

    await user.click(screen.getByRole('combobox'))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
