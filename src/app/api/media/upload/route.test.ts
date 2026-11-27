// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const cookieGet = vi.fn()
vi.mock('next/headers', () => ({ cookies: async () => ({ get: cookieGet }) }))

import { POST } from './route'

function requestWith(file?: File) {
  const form = new FormData()
  if (file) {
    form.append('image', file)
  }
  return new Request('http://localhost/api/media/upload', { method: 'POST', body: form })
}

describe('POST /api/media/upload', () => {
  beforeEach(() => {
    cookieGet.mockReset()
    vi.restoreAllMocks()
  })

  it('returns 401 without a session cookie', async () => {
    cookieGet.mockReturnValue(undefined)

    const response = await POST(requestWith(new File(['x'], 'a.png', { type: 'image/png' })))

    expect(response.status).toBe(401)
  })

  it('rejects non-image files before calling the backend', async () => {
    cookieGet.mockReturnValue({ value: 'tok' })
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const response = await POST(requestWith(new File(['x'], 'a.pdf', { type: 'application/pdf' })))

    expect(response.status).toBe(422)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('forwards the file with the bearer token and relays the backend response', async () => {
    cookieGet.mockReturnValue({ value: 'tok' })
    const fetchMock = vi.fn().mockResolvedValue({
      status: 201,
      json: async () => ({ path: 'images/a.png', url: 'http://x/a.png' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const response = await POST(requestWith(new File(['x'], 'a.png', { type: 'image/png' })))

    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ path: 'images/a.png', url: 'http://x/a.png' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/admin\/media\/images$/)
    expect(init.headers.Authorization).toBe('Bearer tok')
    expect(init.body).toBeInstanceOf(FormData)
  })
})
