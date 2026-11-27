import { Badge, type BadgeProps } from './Badge'

export interface StatusMap {
  label: Record<string, string>
  tone: Record<string, BadgeProps['tone']>
}

export interface StatusBadgeProps {
  status: string
  map: StatusMap
}

/** Renders a status as a labeled Badge, using a caller-supplied label/tone map (orders and quotes have different status sets). */
export function StatusBadge({ status, map }: StatusBadgeProps) {
  return <Badge tone={map.tone[status] ?? 'neutral'}>{map.label[status] ?? status}</Badge>
}

export const ORDER_STATUS_MAP: StatusMap = {
  label: {
    pending: 'En attente',
    confirmed: 'Confirmée',
    delivered: 'Livrée',
    cancelled: 'Annulée',
  },
  tone: {
    pending: 'neutral',
    confirmed: 'accent',
    delivered: 'success',
    cancelled: 'danger',
  },
}

export const QUOTE_STATUS_MAP: StatusMap = {
  label: {
    new: 'Nouveau',
    contacted: 'Contacté',
    closed: 'Clôturé',
  },
  tone: {
    new: 'accent',
    contacted: 'neutral',
    closed: 'success',
  },
}
