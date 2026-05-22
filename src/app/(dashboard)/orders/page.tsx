import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatCurrency, formatDateTime, statusBadge, toNum } from '@/lib/utils'
import { ShoppingCart } from 'lucide-react'

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: { status?: string; businessId?: string }
}) {
  const session = await getServerSession(authOptions)
  const isPlatformAdmin = session?.user.role === 'platform_admin'

  const bizFilter = isPlatformAdmin
    ? searchParams.businessId ? { businessId: searchParams.businessId } : {}
    : { businessId: session!.user.businessId! }

  const orders = await prisma.order.findMany({
    where: {
      ...bizFilter,
      ...(searchParams.status ? { status: searchParams.status } : {}),
    },
    include: {
      customer: { select: { firstName: true, lastName: true } },
      staff: { select: { firstName: true, lastName: true } },
      business: { select: { name: true } },
      _count: { select: { orderItems: true } },
    },
    orderBy: { orderedAt: 'desc' },
    take: 100,
  })

  const businesses = isPlatformAdmin
    ? await prisma.business.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : []

  const STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled']

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">{orders.length} total</p>
        </div>
      </div>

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
                <th className="px-6 py-3 text-left font-medium">Order #</th>
                <th className="px-6 py-3 text-left font-medium">Customer</th>
                {isPlatformAdmin && <th className="px-6 py-3 text-left font-medium">Business</th>}
                <th className="px-6 py-3 text-center font-medium">Items</th>
                <th className="px-6 py-3 text-right font-medium">Total</th>
                <th className="px-6 py-3 text-center font-medium">Type</th>
                <th className="px-6 py-3 text-center font-medium">Status</th>
                <th className="px-6 py-3 text-left font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.id} className="table-row">
                  <td className="px-6 py-3 font-mono text-xs text-slate-700">#{o.orderNumber}</td>
                  <td className="px-6 py-3">
                    <p className="font-medium text-slate-900">{o.customer.firstName} {o.customer.lastName}</p>
                    {o.staff && (
                      <p className="text-xs text-slate-400">{o.staff.firstName} {o.staff.lastName}</p>
                    )}
                  </td>
                  {isPlatformAdmin && (
                    <td className="px-6 py-3 text-xs text-slate-500">{o.business.name}</td>
                  )}
                  <td className="px-6 py-3 text-center text-slate-600">{o._count.orderItems}</td>
                  <td className="px-6 py-3 text-right font-semibold text-slate-900">
                    {formatCurrency(toNum(o.total))}
                    <p className="text-xs font-normal text-slate-400">
                      +{formatCurrency(toNum(o.tip))} tip
                    </p>
                  </td>
                  <td className="px-6 py-3 text-center">
                    <span className="badge bg-slate-100 text-slate-700 capitalize">
                      {o.type.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-center">
                    <span className={`badge ${statusBadge(o.status)}`}>
                      {o.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-500">{formatDateTime(o.orderedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 0 && (
            <div className="text-center py-12">
              <ShoppingCart className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No orders found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
