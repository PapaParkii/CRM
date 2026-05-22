import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatCurrency, formatDateTime, statusBadge, toNum, calcCommission } from '@/lib/utils'
import { CreditCard } from 'lucide-react'
import { StatCard } from '@/components/stat-card'
import { DollarSign, TrendingUp } from 'lucide-react'

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: { businessId?: string }
}) {
  const session = await getServerSession(authOptions)
  const isPlatformAdmin = session?.user.role === 'platform_admin'

  const bizFilter = isPlatformAdmin
    ? searchParams.businessId ? { businessId: searchParams.businessId } : {}
    : { businessId: session!.user.businessId! }

  const payments = await prisma.payment.findMany({
    where: { ...bizFilter, status: 'completed' },
    include: {
      customer: { select: { firstName: true, lastName: true } },
      business: { select: { name: true, commissionRate: true } },
    },
    orderBy: { paidAt: 'desc' },
    take: 200,
  })

  const businesses = isPlatformAdmin
    ? await prisma.business.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : []

  const totalRevenue = payments.reduce((s, p) => s + toNum(p.amount), 0)
  const totalCommission = payments.reduce(
    (s, p) => s + calcCommission(toNum(p.amount), p.business.commissionRate),
    0
  )

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Payments</h1>
          <p className="text-sm text-slate-500 mt-0.5">{payments.length} completed payments</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          icon={DollarSign}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
        />
        <StatCard
          title="Commission Earned"
          value={formatCurrency(totalCommission)}
          sub={`${((totalCommission / (totalRevenue || 1)) * 100).toFixed(1)}% effective rate`}
          icon={TrendingUp}
          iconColor="text-orange-600"
          iconBg="bg-orange-50"
        />
      </div>

      {isPlatformAdmin && (
        <form className="flex gap-3 mb-5">
          <select name="businessId" defaultValue={searchParams.businessId ?? ''} className="input max-w-xs">
            <option value="">All businesses</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button type="submit" className="btn-secondary">Filter</button>
        </form>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wide bg-slate-50">
                <th className="px-6 py-3 text-left font-medium">Date</th>
                <th className="px-6 py-3 text-left font-medium">Customer</th>
                {isPlatformAdmin && <th className="px-6 py-3 text-left font-medium">Business</th>}
                <th className="px-6 py-3 text-center font-medium">Method</th>
                <th className="px-6 py-3 text-right font-medium">Amount</th>
                <th className="px-6 py-3 text-right font-medium">Commission</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id} className="table-row">
                  <td className="px-6 py-3 text-xs text-slate-500">{formatDateTime(p.paidAt)}</td>
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {p.customer.firstName} {p.customer.lastName}
                  </td>
                  {isPlatformAdmin && (
                    <td className="px-6 py-3 text-xs text-slate-500">{p.business.name}</td>
                  )}
                  <td className="px-6 py-3 text-center">
                    <span className="badge bg-slate-100 text-slate-700 capitalize">{p.method}</span>
                  </td>
                  <td className="px-6 py-3 text-right font-semibold text-slate-900">
                    {formatCurrency(toNum(p.amount))}
                  </td>
                  <td className="px-6 py-3 text-right font-medium text-emerald-700">
                    {formatCurrency(calcCommission(toNum(p.amount), p.business.commissionRate))}
                    <p className="text-xs font-normal text-slate-400">
                      {(toNum(p.business.commissionRate) * 100).toFixed(1)}%
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
            {payments.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td className="px-6 py-3 font-semibold text-slate-900" colSpan={isPlatformAdmin ? 4 : 3}>
                    Total ({payments.length} payments)
                  </td>
                  <td className="px-6 py-3 text-right font-bold text-slate-900">
                    {formatCurrency(totalRevenue)}
                  </td>
                  <td className="px-6 py-3 text-right font-bold text-emerald-700">
                    {formatCurrency(totalCommission)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
          {payments.length === 0 && (
            <div className="text-center py-12">
              <CreditCard className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No payments found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
