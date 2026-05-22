import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatCurrency, formatDate, formatDateTime, statusBadge, toNum } from '@/lib/utils'
import { ArrowLeft, Phone, Mail, Star } from 'lucide-react'

export default async function CustomerDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  const customer = await prisma.customer.findUnique({
    where: { id: params.id },
    include: {
      business: { select: { name: true, commissionRate: true } },
      appointments: {
        include: {
          staff: { select: { firstName: true, lastName: true } },
          appointmentServices: { include: { service: { select: { name: true } } } },
        },
        orderBy: { startTime: 'desc' },
        take: 15,
      },
      orders: { include: { orderItems: true }, orderBy: { orderedAt: 'desc' }, take: 15 },
      payments: { orderBy: { paidAt: 'desc' }, take: 15 },
      loyaltyAccount: { include: { transactions: { orderBy: { createdAt: 'desc' }, take: 8 } } },
      reviews: { orderBy: { reviewedAt: 'desc' } },
    },
  })

  if (!customer) notFound()

  const canView =
    session?.user.role === 'platform_admin' || session?.user.businessId === customer.businessId

  if (!canView) redirect('/customers')

  const totalSpend = customer.payments.reduce((s, p) => s + toNum(p.amount), 0)
  const repeatCustomer = customer.appointments.length + customer.orders.length > 1

  const TIER_COLORS: Record<string, string> = {
    platinum: 'bg-purple-100 text-purple-800',
    gold: 'bg-yellow-100 text-yellow-800',
    silver: 'bg-slate-100 text-slate-700',
    bronze: 'bg-orange-100 text-orange-800',
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/customers" className="btn-secondary py-1.5 px-3">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="page-title">{customer.firstName} {customer.lastName}</h1>
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
            <span>{customer.business.name}</span>
            {repeatCustomer && (
              <span className="badge bg-green-100 text-green-800">Returning customer</span>
            )}
          </div>
        </div>
      </div>

      {/* Profile cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card p-4 space-y-2 text-sm text-slate-600">
          {customer.email && <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-slate-400" />{customer.email}</div>}
          {customer.phone && <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-slate-400" />{customer.phone}</div>}
          {customer.dateOfBirth && <div className="text-xs text-slate-400">DOB: {formatDate(customer.dateOfBirth)}</div>}
          {customer.notes && <div className="text-xs text-slate-500 italic border-t pt-2">{customer.notes}</div>}
        </div>

        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Spending</p>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalSpend)}</p>
          <p className="text-xs text-slate-400 mt-1">
            {customer.payments.length} payment{customer.payments.length !== 1 ? 's' : ''}
          </p>
          <p className="text-xs text-slate-400">Last visit: {formatDate(customer.lastVisit)}</p>
        </div>

        <div className="card p-5">
          {customer.loyaltyAccount ? (
            <>
              <div className="flex items-center gap-2 mb-3">
                <Star className="h-4 w-4 text-yellow-500" />
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Loyalty</p>
              </div>
              <span className={`badge text-sm px-3 py-1 ${TIER_COLORS[customer.loyaltyAccount.tier] ?? ''}`}>
                {customer.loyaltyAccount.tier}
              </span>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500">
                <div>
                  <p className="text-lg font-bold text-slate-900">{customer.loyaltyAccount.pointsBalance}</p>
                  <p>Points balance</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900">{customer.loyaltyAccount.pointsLifetime}</p>
                  <p>Lifetime points</p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400">Not enrolled in loyalty</p>
          )}
        </div>
      </div>

      {/* Appointments + Orders tabs */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Appointments ({customer.appointments.length})</h2>
          </div>
          {customer.appointments.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-400">No appointments</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {customer.appointments.map((a) => (
                <li key={a.id} className="px-6 py-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{formatDateTime(a.startTime)}</p>
                      <p className="text-xs text-slate-500">
                        {a.appointmentServices.map((s) => s.service.name).join(', ') || 'No services'}
                      </p>
                    </div>
                    <span className={`badge ${statusBadge(a.status)}`}>{a.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Orders ({customer.orders.length})</h2>
          </div>
          {customer.orders.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-400">No orders</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {customer.orders.map((o) => (
                <li key={o.id} className="px-6 py-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-900">#{o.orderNumber}</p>
                      <p className="text-xs text-slate-500">{formatDate(o.orderedAt)} · {o.orderItems.length} item(s)</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatCurrency(toNum(o.total))}</p>
                      <span className={`badge text-xs ${statusBadge(o.status)}`}>{o.status}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
