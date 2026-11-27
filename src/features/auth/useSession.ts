'use client'

import { useQuery } from '@tanstack/react-query'
import { getSession } from './api'

export function useSession() {
  return useQuery({
    queryKey: ['admin-session'],
    queryFn: getSession,
  })
}
