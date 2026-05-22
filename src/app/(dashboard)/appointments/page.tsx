import { getServerSession } from 'next-auth'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatDateTime, statusBadge, formatCurrency, toNum } from '@/lib/utils'
import { CalendarCheck, Plus } from 'lucide-react'

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: { status?: string; businessId?: string }
}) {
  const session = await getServerSession(authOptions)
  const isPlatformAdmin = session?.user.role === 'platform_admin'

  const bizFilter = isPlatformAdmin
    ? searchParams.businessId ? { businessId: searchParams.businessId } : {}
    : { businessId: session!.user.businessId! }

  const appointments = await prisma.appointment.findMany({
    where: {
      ...bizFilter,
      ...(searchParams.status ? { status: searchParams.status } : {}),
    },
    include: {
      customer: { select: { firstName: true, lastName: true, phone: true } },
      staff: { select: { firstName: true, lastName: true } },
      business: { select: { name: true } },
      location: { select: { name: true } },
      appointmentServices: {
        include: { service: { select: { name: true } } },
      },
    },
    orderBy: { startTime: 'desc' },
    take: 100,
  })

  const businesses = isPlatformAdmin
    ? await prisma.business.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : []

  const STATUSES = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show']

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Appointments</h1>
          <p className="text-sm text-slate-500 mt-0.5">{appointments.length} total</p>
        </div>
        <Link href="/appointments/new" className="btn-primary">
          <Plus className="h-4 w-4" /> New Appointment
        </Link>
      </div>

      {/* Filters */}
      <form className="flex flex-wrap gap-3 mb-5">
        <select name="status" defaultValue={searchParams.status ?? ''} className="input max-w-xs">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        {isPlatformAdmin && (
          <select name="businessId" defaultValue={searchParams.businessId ?? ''} className="input max-w-xs">
            <option value="">All businesses</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        )}
        <button type="submit" className="btn-secondary">Filter</button>
      </form>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wide bg-slate-50">
                <th className="px-6 py-3 text-left font-medium">Date & Time</th>
                <th className="px-6 py-3 text-left font-medium">Customer</th>
                {isPlatformAdmin && <th className="px-6 py-3 text-left font-medium">Business</th>}
                <th className="px-6 py-3 text-left font-medium">Services</th>
                <th className="px-6 py-3 text-left font-medium">Staff</th>
                <th className="px-6 py-3 text-right font-medium">Total</th>
                <th className="px-6 py-3 text-center font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((a) => {
                const serviceTotal = a.appointmentServices.reduce(
                  (s, as) => s + toNum(as.priceCharged) * as.qty,
                  0
                )
                return (
                  <tr key={a.id} className="table-row">
                    <td className="px-6 py-3 text-xs text-slate-600">{formatDateTime(a.startTime)}</td>
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900">{a.customer.firstName} {a.customer.lastName}</p>
                      <p className="text-xs text-slate-400">{a.customer.phone ?? ''}</p>
                    </td>
                    {isPlatformAdmin && (
                      <td className="px-6 py-3 text-xs text-slate-500">{a.business.name}</td>
                    )}
                    <td className="px-6 py-3 text-xs text-slate-600 max-w-xs">
                      {a.appointmentServices.length > 0
                        ? a.appointmentServices.map((s) => s.service.name).join(', ')
                        : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-600">
                      {a.staff ? `${a.staff.firstName} ${a.staff.lastName}` : '—'}
                    </td>
                    <td className="px-6 py-3 text-right font-medium text-slate-900">
                      {serviceTotal > 0 ? formatCurrency(serviceTotal) : '—'}
                    </td>
                    <td className="px-6 py-3 text-center">
                      <span className={`badge ${statusBadge(a.status)}`}>
                        {a.status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {appointments.length === 0 && (
            <div className="text-center py-12">
              <CalendarCheck className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No appointments found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
