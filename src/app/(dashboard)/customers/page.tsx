import { getServerSession } from 'next-auth'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatDate, statusBadge } from '@/lib/utils'
import { Users, UserPlus } from 'lucide-react'

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: { businessId?: string; search?: string }
}) {
  const session = await getServerSession(authOptions)
  const isPlatformAdmin = session?.user.role === 'platform_admin'

  const bizFilter = isPlatformAdmin
    ? searchParams.businessId ? { businessId: searchParams.businessId } : {}
    : { businessId: session!.user.businessId! }

  const customers = await prisma.customer.findMany({
    where: {
      ...bizFilter,
      ...(searchParams.search
        ? {
            OR: [
              { firstName: { contains: searchParams.search, mode: 'insensitive' } },
              { lastName: { contains: searchParams.search, mode: 'insensitive' } },
              { email: { contains: searchParams.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      business: { select: { name: true } },
      _count: { select: { appointments: true, orders: true } },
      loyaltyAccount: { select: { tier: true, pointsBalance: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  const businesses = isPlatformAdmin
    ? await prisma.business.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : []

  const TIER_COLORS: Record<string, string> = {
    platinum: 'bg-purple-100 text-purple-800',
    gold: 'bg-yellow-100 text-yellow-800',
    silver: 'bg-slate-100 text-slate-700',
    bronze: 'bg-orange-100 text-orange-800',
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="text-sm text-slate-500 mt-0.5">{customers.length} customers</p>
        </div>
        <Link href="/customers/new" className="btn-primary">
          <UserPlus className="h-4 w-4" /> Add Customer
        </Link>
      </div>

      {/* Filters */}
      <form className="flex gap-3 mb-5">
        <input
          name="search"
          defaultValue={searchParams.search}
          className="input max-w-xs"
          placeholder="Search name, email..."
        />
        {isPlatformAdmin && (
          <select name="businessId" defaultValue={searchParams.businessId} className="input max-w-xs">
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
                <th className="px-6 py-3 text-left font-medium">Customer</th>
                {isPlatformAdmin && <th className="px-6 py-3 text-left font-medium">Business</th>}
                <th className="px-6 py-3 text-left font-medium">Contact</th>
                <th className="px-6 py-3 text-right font-medium">Visits</th>
                <th className="px-6 py-3 text-left font-medium">Loyalty</th>
                <th className="px-6 py-3 text-left font-medium">Last Visit</th>
                <th className="px-6 py-3 text-left font-medium">Joined</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => {
                const visits = c._count.appointments + c._count.orders
                return (
                  <tr key={c.id} className="table-row">
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                          {c.firstName[0]}{c.lastName[0]}
                        </div>
                        <p className="font-medium text-slate-900">{c.firstName} {c.lastName}</p>
                      </div>
                    </td>
                    {isPlatformAdmin && (
                      <td className="px-6 py-3 text-slate-600 text-xs">{c.business.name}</td>
                    )}
                    <td className="px-6 py-3 text-slate-500 text-xs">
                      <p>{c.email ?? '—'}</p>
                      <p>{c.phone ?? ''}</p>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span className={`badge ${visits > 1 ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>
                        {visits} visit{visits !== 1 ? 's' : ''}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      {c.loyaltyAccount ? (
                        <div>
                          <span className={`badge ${TIER_COLORS[c.loyaltyAccount.tier] ?? 'bg-gray-100 text-gray-700'}`}>
                            {c.loyaltyAccount.tier}
                          </span>
                          <p className="text-xs text-slate-400 mt-0.5">{c.loyaltyAccount.pointsBalance} pts</p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-500">{formatDate(c.lastVisit)}</td>
                    <td className="px-6 py-3 text-xs text-slate-400">{formatDate(c.createdAt)}</td>
                    <td className="px-6 py-3">
                      <Link href={`/customers/${c.id}`} className="btn-secondary text-xs py-1.5">
                        View
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {customers.length === 0 && (
            <div className="text-center py-12">
              <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No customers found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
