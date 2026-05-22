import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatDate } from '@/lib/utils'
import { Star } from 'lucide-react'

const TIER_COLORS: Record<string, string> = {
  platinum: 'bg-purple-100 text-purple-800',
  gold: 'bg-yellow-100 text-yellow-800',
  silver: 'bg-slate-100 text-slate-700',
  bronze: 'bg-orange-100 text-orange-800',
}

const TIER_ORDER = ['platinum', 'gold', 'silver', 'bronze']

export default async function LoyaltyPage({
  searchParams,
}: {
  searchParams: { businessId?: string; tier?: string }
}) {
  const session = await getServerSession(authOptions)
  const isPlatformAdmin = session?.user.role === 'platform_admin'

  const bizFilter = isPlatformAdmin
    ? searchParams.businessId ? { businessId: searchParams.businessId } : {}
    : { businessId: session!.user.businessId! }

  const accounts = await prisma.loyaltyAccount.findMany({
    where: {
      ...bizFilter,
      ...(searchParams.tier ? { tier: searchParams.tier } : {}),
    },
    include: {
      customer: { select: { firstName: true, lastName: true, email: true } },
      business: { select: { name: true } },
    },
    orderBy: { pointsLifetime: 'desc' },
  })

  const businesses = isPlatformAdmin
    ? await prisma.business.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : []

  const tierCounts = TIER_ORDER.reduce<Record<string, number>>((acc, t) => {
    acc[t] = accounts.filter((a) => a.tier === t).length
    return acc
  }, {})

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Loyalty Accounts</h1>
          <p className="text-sm text-slate-500 mt-0.5">{accounts.length} enrolled customers</p>
        </div>
      </div>

      {/* Tier summary */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {TIER_ORDER.map((tier) => (
          <div key={tier} className="card p-4 text-center">
            <p className="text-2xl font-bold text-slate-900">{tierCounts[tier] ?? 0}</p>
            <span className={`badge mt-1 capitalize ${TIER_COLORS[tier]}`}>{tier}</span>
          </div>
        ))}
      </div>

      <form className="flex flex-wrap gap-3 mb-5">
        <select name="tier" defaultValue={searchParams.tier ?? ''} className="input max-w-xs">
          <option value="">All tiers</option>
          {TIER_ORDER.map((t) => (
            <option key={t} value={t} className="capitalize">{t}</option>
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
                <th className="px-6 py-3 text-left font-medium">Customer</th>
                {isPlatformAdmin && <th className="px-6 py-3 text-left font-medium">Business</th>}
                <th className="px-6 py-3 text-center font-medium">Tier</th>
                <th className="px-6 py-3 text-right font-medium">Balance</th>
                <th className="px-6 py-3 text-right font-medium">Lifetime</th>
                <th className="px-6 py-3 text-left font-medium">Enrolled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((a) => (
                <tr key={a.id} className="table-row">
                  <td className="px-6 py-3">
                    <p className="font-medium text-slate-900">{a.customer.firstName} {a.customer.lastName}</p>
                    <p className="text-xs text-slate-400">{a.customer.email ?? '—'}</p>
                  </td>
                  {isPlatformAdmin && (
                    <td className="px-6 py-3 text-xs text-slate-500">{a.business.name}</td>
                  )}
                  <td className="px-6 py-3 text-center">
                    <span className={`badge capitalize ${TIER_COLORS[a.tier] ?? 'bg-gray-100 text-gray-700'}`}>
                      {a.tier}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right font-semibold text-slate-900">
                    {a.pointsBalance.toLocaleString()} pts
                  </td>
                  <td className="px-6 py-3 text-right text-slate-500">
                    {a.pointsLifetime.toLocaleString()} pts
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-400">{formatDate(a.enrolledAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {accounts.length === 0 && (
            <div className="text-center py-12">
              <Star className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No loyalty accounts found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
