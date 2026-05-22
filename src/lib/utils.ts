import { Decimal } from '@prisma/client/runtime/library'

export function cn(...inputs: (string | undefined | null | false)[]) {
  return inputs.filter(Boolean).join(' ')
}

export function toNum(val: Decimal | number | null | undefined): number {
  if (val == null) return 0
  if (typeof val === 'number') return val
  return parseFloat(val.toString())
}

export function formatCurrency(amount: number | Decimal | null | undefined): string {
  const n = toNum(amount)
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(date))
}

export function formatPercent(rate: number | Decimal | null | undefined): string {
  const n = toNum(rate)
  return `${(n * 100).toFixed(1)}%`
}

export const STATUS_COLORS: Record<string, string> = {
  // Appointments
  scheduled: 'bg-blue-100 text-blue-800',
  confirmed: 'bg-indigo-100 text-indigo-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  no_show: 'bg-orange-100 text-orange-800',
  // Orders
  pending: 'bg-yellow-100 text-yellow-800',
  in_progress: 'bg-blue-100 text-blue-800',
  fulfilled: 'bg-green-100 text-green-800',
  // Payments
  refunded: 'bg-purple-100 text-purple-800',
  failed: 'bg-red-100 text-red-800',
  // Campaigns
  draft: 'bg-gray-100 text-gray-800',
  sent: 'bg-green-100 text-green-800',
  // Business
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-800',
}

export function statusBadge(status: string): string {
  return STATUS_COLORS[status.toLowerCase()] ?? 'bg-gray-100 text-gray-800'
}

export function calcCommission(revenue: number, rate: number | Decimal): number {
  return revenue * toNum(rate)
}
