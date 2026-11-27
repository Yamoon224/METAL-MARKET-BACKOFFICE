import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DataTable, type Column, type Row } from './DataTable'

const columns: Column[] = [
  { header: 'Nom' },
  { header: 'Prix', type: 'number', align: 'right' },
]

function rowsOf(entries: Array<[string, number]>): Row[] {
  return entries.map(([name, price], index) => ({
    key: index,
    cells: [name, { value: price, node: `${price} FCFA`, text: `${price} FCFA` }],
  }))
}

describe('DataTable', () => {
  it('renders every row and column header', () => {
    render(<DataTable columns={columns} rows={rowsOf([['Fer à béton', 5000], ['Tôle', 8000]])} />)

    expect(screen.getByText('Fer à béton')).toBeInTheDocument()
    expect(screen.getByText('Tôle')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: /nom/i })).toBeInTheDocument()
  })

  it('shows the empty message when there are no rows', () => {
    render(<DataTable columns={columns} rows={[]} emptyMessage="Aucun produit." />)

    expect(screen.getByText('Aucun produit.')).toBeInTheDocument()
  })

  it('shows a loading state instead of rows', () => {
    render(<DataTable columns={columns} rows={rowsOf([['Fer à béton', 5000]])} loading />)

    expect(screen.getByRole('status')).toHaveTextContent('Chargement…')
    expect(screen.queryByText('Fer à béton')).not.toBeInTheDocument()
  })

  it('sorts rows when a column header is clicked, cycling asc -> desc -> none', async () => {
    const user = userEvent.setup()
    render(<DataTable columns={columns} rows={rowsOf([['Tôle', 8000], ['Fer à béton', 5000]])} searchable={false} />)

    const header = screen.getByRole('button', { name: /prix/i })
    const namesInOrder = () => screen.getAllByRole('row').slice(1).map((row) => row.textContent ?? '')

    await user.click(header)
    expect(namesInOrder()[0]).toContain('Fer à béton')

    await user.click(header)
    expect(namesInOrder()[0]).toContain('Tôle')
  })

  it('filters rows by search query across non-action columns', async () => {
    const user = userEvent.setup()
    render(<DataTable columns={columns} rows={rowsOf([['Fer à béton', 5000], ['Tôle', 8000]])} />)

    await user.type(screen.getByPlaceholderText('Rechercher…'), 'tole')

    expect(screen.getByText('Tôle')).toBeInTheDocument()
    expect(screen.queryByText('Fer à béton')).not.toBeInTheDocument()
  })

  it('paginates rows and navigates with next/previous', async () => {
    const user = userEvent.setup()
    const rows = rowsOf(Array.from({ length: 15 }, (_, i) => [`Produit ${i + 1}`, i]))
    render(<DataTable columns={columns} rows={rows} pageSize={10} />)

    expect(screen.getByText('Produit 1')).toBeInTheDocument()
    expect(screen.queryByText('Produit 11')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /suivant/i }))

    expect(screen.getByText('Produit 11')).toBeInTheDocument()
    expect(screen.queryByText('Produit 1')).not.toBeInTheDocument()
  })
})
