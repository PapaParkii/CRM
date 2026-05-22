import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatCurrency, formatDate, statusBadge, toNum, calcCommission } from '@/lib/utils'
import { Plus, Building2 } from 'lucide-react'

export default async function BusinessesPage() {
  const session = await getServerSession(authOptions)
  if (session?.user.role !== 'platform_admin') redirect('/')

  const businesses = await prisma.business.findMany({
    include: {
      _count: { select: { customers: true, staff: true, appointments: true } },
      payments: { where: { status: 'completed' }, select: { amount: true } },
    },
    orderBy: { name: 'asc' },
  })

  const enriched = businesses.map((b) => {
    const revenue = b.payments.reduce((s, p) => s + toNum(p.amount), 0)
    return { ...b, revenue, commission: calcCommission(revenue, b.commissionRate) }
  })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Businesses</h1>
          <p className="text-sm text-slate-500 mt-0.5">{enriched.length} businesses on the platform</p>
        </div>
        <Link href="/businesses/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Add Business
        </Link>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wide bg-slate-50">
                <th className="px-6 py-3 text-left font-medium">Business</th>
                <th className="px-6 py-3 text-left font-medium">Location</th>
                <th className="px-6 py-3 text-right font-medium">Customers</th>
                <th className="px-6 py-3 text-right font-medium">Revenue</th>
                <th className="px-6 py-3 text-right font-medium">Commission</th>
                <th className="px-6 py-3 text-center font-medium">Status</th>
                <th className="px-6 py-3 text-left font-medium">Since</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enriched.map((b) => (
                <tr key={b.id} className="table-row">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
                        <Building2 className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{b.name}</p>
                        <p className="text-xs text-slate-500 capitalize">{b.type}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {b.city && b.state ? `${b.city}, ${b.state}` : b.city ?? b.state ?? '—'}
                  </td>
                  <td className="px-6 py-4 text-right text-slate-700">{b._count.customers}</td>
                  <td className="px-6 py-4 text-right font-medium text-slate-900">{formatCurrency(b.revenue)}</td>
                  <td className="px-6 py-4 text-right">
                    <p className="font-semibold text-emerald-700">{formatCurrency(b.commission)}</p>
                    <p className="text-xs text-slate-400">{(toNum(b.commissionRate) * 100).toFixed(1)}% rate</p>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`badge ${b.active ? statusBadge('active') : statusBadge('inactive')}`}>
                      {b.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs">{formatDate(b.createdAt)}</td>
                  <td className="px-6 py-4">
                    <Link href={`/businesses/${b.id}`} className="btn-secondary text-xs py-1.5">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {enriched.length === 0 && (
            <p className="text-center py-12 text-sm text-slate-400">No businesses yet. Add your first one.</p>
          )}
        </div>
      </div>
    </div>
  )
}
