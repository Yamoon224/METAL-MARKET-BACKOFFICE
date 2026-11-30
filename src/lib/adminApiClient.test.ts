import { uuid } from '@/test/uuid'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { adminApiFetch } from '@/lib/adminApiClient'
import { ApiError } from '@/lib/apiClient'

describe('adminApiFetch', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('calls the local admin proxy route and returns parsed JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ data: [{ id: uuid(1) }] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await adminApiFetch<{ data: unknown[] }>('/products')

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/products',
      expect.objectContaining({ method: 'GET' }),
    )
    expect(result).toEqual({ data: [{ id: uuid(1) }] })
  })

  it('returns undefined for a 204 response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ status: 204, ok: true, json: async () => null }),
    )

    const result = await adminApiFetch('/products/1', { method: 'DELETE' })

    expect(result).toBeUndefined()
  })

  it('throws an ApiError with the parsed body on a non-2xx response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 422,
        ok: false,
        json: async () => ({ message: 'Invalide', errors: { name: ['Requis'] } }),
      }),
    )

    await expect(adminApiFetch('/products', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 422,
      body: { message: 'Invalide', errors: { name: ['Requis'] } },
    })
  })

  it('rejects with an instance of ApiError specifically', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ status: 500, ok: false, json: async () => ({ message: 'Erreur' }) }),
    )

    await expect(adminApiFetch('/products')).rejects.toBeInstanceOf(ApiError)
  })
})
