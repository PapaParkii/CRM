import { getServerSession } from 'next-auth'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { UserCircle } from 'lucide-react'

export default async function StaffPage({
  searchParams,
}: {
  searchParams: { businessId?: string }
}) {
  const session = await getServerSession(authOptions)
  const isPlatformAdmin = session?.user.role === 'platform_admin'

  const bizFilter = isPlatformAdmin
    ? searchParams.businessId ? { businessId: searchParams.businessId } : {}
    : { businessId: session!.user.businessId! }

  const staff = await prisma.staff.findMany({
    where: bizFilter,
    include: {
      business: { select: { name: true } },
      location: { select: { name: true } },
      _count: { select: { appointments: true } },
    },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  })

  const businesses = isPlatformAdmin
    ? await prisma.business.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Staff</h1>
          <p className="text-sm text-slate-500 mt-0.5">{staff.length} team members</p>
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

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wide bg-slate-50">
                <th className="px-6 py-3 text-left font-medium">Name</th>
                {isPlatformAdmin && <th className="px-6 py-3 text-left font-medium">Business</th>}
                <th className="px-6 py-3 text-left font-medium">Role</th>
                <th className="px-6 py-3 text-left font-medium">Location</th>
                <th className="px-6 py-3 text-left font-medium">Contact</th>
                <th className="px-6 py-3 text-right font-medium">Appointments</th>
                <th className="px-6 py-3 text-center font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((s) => (
                <tr key={s.id} className="table-row">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-xs font-medium text-indigo-700">
                        {s.firstName[0]}{s.lastName[0]}
                      </div>
                      <p className="font-medium text-slate-900">{s.firstName} {s.lastName}</p>
                    </div>
                  </td>
                  {isPlatformAdmin && (
                    <td className="px-6 py-3 text-xs text-slate-500">{s.business.name}</td>
                  )}
                  <td className="px-6 py-3 text-slate-600 capitalize">{s.role}</td>
                  <td className="px-6 py-3 text-xs text-slate-500">{s.location?.name ?? '—'}</td>
                  <td className="px-6 py-3 text-xs text-slate-500">
                    <p>{s.email ?? '—'}</p>
                    <p>{s.phone ?? ''}</p>
                  </td>
                  <td className="px-6 py-3 text-right text-slate-700">{s._count.appointments}</td>
                  <td className="px-6 py-3 text-center">
                    <span className={`badge ${s.active ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>
                      {s.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {staff.length === 0 && (
            <div className="text-center py-12">
              <UserCircle className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No staff found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
