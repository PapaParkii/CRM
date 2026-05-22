import { getServerSession } from 'next-auth'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import {
  formatCurrency, formatDate, formatDateTime, statusBadge, toNum, calcCommission,
} from '@/lib/utils'
import { ArrowLeft, MapPin, Phone, Mail, TrendingUp } from 'lucide-react'

export default async function BusinessDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  const canView =
    session?.user.role === 'platform_admin' || session?.user.businessId === params.id

  if (!canView) redirect('/')

  const business = await prisma.business.findUnique({
    where: { id: params.id },
    include: {
      locations: true,
      _count: { select: { customers: true, staff: true, appointments: true, orders: true } },
      payments: {
        where: { status: 'completed' },
        orderBy: { paidAt: 'desc' },
        take: 10,
        include: { customer: { select: { firstName: true, lastName: true } } },
      },
      customers: {
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { _count: { select: { appointments: true, orders: true } } },
      },
      appointments: {
        where: { startTime: { gte: new Date() }, status: { in: ['scheduled', 'confirmed'] } },
        orderBy: { startTime: 'asc' },
        take: 5,
        include: {
          customer: { select: { firstName: true, lastName: true } },
          staff: { select: { firstName: true, lastName: true } },
        },
      },
    },
  })

  if (!business) notFound()

  const totalRevenue = business.payments.reduce((s, p) => s + toNum(p.amount), 0)
  const commission = calcCommission(totalRevenue, business.commissionRate)

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        {session?.user.role === 'platform_admin' && (
          <Link href="/businesses" className="btn-secondary py-1.5 px-3">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        )}
        <div>
          <h1 className="page-title">{business.name}</h1>
          <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
            <span className="capitalize">{business.type}</span>
            {business.city && <><span>·</span><span>{business.city}, {business.state}</span></>}
            <span className={`badge ${business.active ? statusBadge('active') : statusBadge('inactive')}`}>
              {business.active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>

      {/* Contact + commission row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card p-4 space-y-2 text-sm text-slate-600">
          {business.phone && (
            <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-slate-400" />{business.phone}</div>
          )}
          {business.email && (
            <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-slate-400" />{business.email}</div>
          )}
          {(business.address || business.city) && (
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
              {[business.address, business.city, business.state, business.zip].filter(Boolean).join(', ')}
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-slate-400">
            Member since {formatDate(business.createdAt)}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Revenue (last 10 payments)</p>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalRevenue)}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-slate-500">Commission ({(toNum(business.commissionRate) * 100).toFixed(1)}%):</span>
            <span className="text-sm font-semibold text-emerald-700">{formatCurrency(commission)}</span>
          </div>
        </div>

        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Quick Stats</p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-2xl font-bold text-slate-900">{business._count.customers}</p><p className="text-xs text-slate-500">Customers</p></div>
            <div><p className="text-2xl font-bold text-slate-900">{business._count.staff}</p><p className="text-xs text-slate-500">Staff</p></div>
            <div><p className="text-2xl font-bold text-slate-900">{business._count.appointments}</p><p className="text-xs text-slate-500">Appointments</p></div>
            <div><p className="text-2xl font-bold text-slate-900">{business._count.orders}</p><p className="text-xs text-slate-500">Orders</p></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent payments */}
        <div className="card">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Recent Payments</h2>
          </div>
          {business.payments.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-400">No payments recorded</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {business.payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between px-6 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {p.customer.firstName} {p.customer.lastName}
                    </p>
                    <p className="text-xs text-slate-400 capitalize">{p.method} · {formatDateTime(p.paidAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">{formatCurrency(toNum(p.amount))}</p>
                    <p className="text-xs text-emerald-600">
                      +{formatCurrency(calcCommission(toNum(p.amount), business.commissionRate))} commission
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent customers */}
        <div className="card">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent Customers</h2>
            <Link href={`/customers?businessId=${business.id}`} className="text-xs text-blue-600 hover:text-blue-700">
              View all →
            </Link>
          </div>
          {business.customers.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-400">No customers yet</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {business.customers.map((c) => (
                <li key={c.id} className="flex items-center justify-between px-6 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium">
                      {c.firstName[0]}{c.lastName[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{c.firstName} {c.lastName}</p>
                      <p className="text-xs text-slate-400">{c.email ?? c.phone ?? '—'}</p>
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-400">
                    <p>{c._count.appointments} appts</p>
                    <p>{c._count.orders} orders</p>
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
