import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatCurrency, toNum } from '@/lib/utils'
import { Wrench } from 'lucide-react'

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: { businessId?: string }
}) {
  const session = await getServerSession(authOptions)
  const isPlatformAdmin = session?.user.role === 'platform_admin'

  const bizFilter = isPlatformAdmin
    ? searchParams.businessId ? { businessId: searchParams.businessId } : {}
    : { businessId: session!.user.businessId! }

  const services = await prisma.service.findMany({
    where: bizFilter,
    include: {
      business: { select: { name: true } },
      _count: { select: { appointmentServices: true } },
    },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  })

  const businesses = isPlatformAdmin
    ? await prisma.business.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : []

  const grouped = services.reduce<Record<string, typeof services>>((acc, s) => {
    const cat = s.category ?? 'Uncategorized'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(s)
    return acc
  }, {})

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Services</h1>
          <p className="text-sm text-slate-500 mt-0.5">{services.length} services</p>
        </div>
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

      {services.length === 0 ? (
        <div className="card text-center py-16">
          <Wrench className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-400">No services found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category} className="card overflow-hidden">
              <div className="px-6 py-3 bg-slate-50 border-b border-slate-100">
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{category}</h2>
              </div>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-100">
                  {items.map((s) => (
                    <tr key={s.id} className="table-row">
                      <td className="px-6 py-3">
                        <p className="font-medium text-slate-900">{s.name}</p>
                        {s.description && <p className="text-xs text-slate-400 mt-0.5">{s.description}</p>}
                      </td>
                      {isPlatformAdmin && (
                        <td className="px-6 py-3 text-xs text-slate-500">{s.business.name}</td>
                      )}
                      <td className="px-6 py-3 text-slate-600">{s.durationMins} min</td>
                      <td className="px-6 py-3 font-semibold text-slate-900">{formatCurrency(toNum(s.price))}</td>
                      <td className="px-6 py-3 text-xs text-slate-400">{s._count.appointmentServices} bookings</td>
                      <td className="px-6 py-3">
                        <span className={`badge ${s.active ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>
                          {s.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
