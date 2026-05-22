import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { StatCard } from '@/components/stat-card'
import { formatCurrency, formatDateTime, formatDate, statusBadge, toNum, calcCommission } from '@/lib/utils'
import { Building2, Users, CalendarCheck, DollarSign, TrendingUp, Clock } from 'lucide-react'

async function getDashboardData(userId: string, role: string, businessId: string | null) {
  const isPlatformAdmin = role === 'platform_admin'
  const bizFilter = isPlatformAdmin ? {} : { businessId: businessId! }

  const [customerCount, appointmentCount, payments, upcoming, recentCustomers, businesses] =
    await Promise.all([
      prisma.customer.count({ where: bizFilter }),
      prisma.appointment.count({ where: bizFilter }),
      prisma.payment.findMany({
        where: { ...bizFilter, status: 'completed' },
        include: { business: { select: { commissionRate: true, name: true, id: true } } },
      }),
      prisma.appointment.findMany({
        where: { ...bizFilter, startTime: { gte: new Date() }, status: { in: ['scheduled', 'confirmed'] } },
        include: {
          customer: { select: { firstName: true, lastName: true } },
          business: { select: { name: true } },
          staff: { select: { firstName: true, lastName: true } },
        },
        orderBy: { startTime: 'asc' },
        take: 6,
      }),
      prisma.customer.findMany({
        where: bizFilter,
        include: { business: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      isPlatformAdmin
        ? prisma.business.findMany({
            where: { active: true },
            include: {
              _count: { select: { customers: true } },
              payments: { where: { status: 'completed' }, select: { amount: true } },
            },
            orderBy: { name: 'asc' },
          })
        : [],
    ])

  const totalRevenue = payments.reduce((s, p) => s + toNum(p.amount), 0)
  const totalCommission = payments.reduce(
    (s, p) => s + calcCommission(toNum(p.amount), p.business.commissionRate),
    0
  )

  const businessStats = businesses.map((b) => {
    const rev = b.payments.reduce((s, p) => s + toNum(p.amount), 0)
    return { ...b, revenue: rev, commission: calcCommission(rev, b.commissionRate) }
  })

  return {
    isPlatformAdmin,
    customerCount,
    appointmentCount,
    totalRevenue,
    totalCommission,
    upcoming,
    recentCustomers,
    businessStats,
    businessCount: businesses.length,
  }
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)!
  const data = await getDashboardData(
    session!.user.id,
    session!.user.role,
    session!.user.businessId
  )

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Welcome back, {session!.user.name}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {data.isPlatformAdmin && (
          <StatCard
            title="Total Businesses"
            value={data.businessCount.toString()}
            icon={Building2}
            iconColor="text-violet-600"
            iconBg="bg-violet-50"
          />
        )}
        <StatCard
          title="Total Customers"
          value={data.customerCount.toLocaleString()}
          icon={Users}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(data.totalRevenue)}
          sub="from completed payments"
          icon={DollarSign}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
        />
        <StatCard
          title="Commission Earned"
          value={formatCurrency(data.totalCommission)}
          sub="across all businesses"
          icon={TrendingUp}
          iconColor="text-orange-600"
          iconBg="bg-orange-50"
        />
        <StatCard
          title="Appointments"
          value={data.appointmentCount.toLocaleString()}
          icon={CalendarCheck}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        {/* Upcoming appointments */}
        <div className="card">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-400" />
              Upcoming Appointments
            </h2>
            <span className="text-xs text-slate-400">{data.upcoming.length} scheduled</span>
          </div>
          {data.upcoming.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-400">No upcoming appointments</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.upcoming.map((appt) => (
                <li key={appt.id} className="flex items-center justify-between px-6 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {appt.customer.firstName} {appt.customer.lastName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {data.isPlatformAdmin && `${appt.business.name} · `}
                      {appt.staff ? `${appt.staff.firstName} ${appt.staff.lastName}` : 'Unassigned'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-slate-700">{formatDateTime(appt.startTime)}</p>
                    <span className={`badge mt-1 ${statusBadge(appt.status)}`}>{appt.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent customers */}
        <div className="card">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-slate-400" />
              Recent Customers
            </h2>
          </div>
          {data.recentCustomers.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-400">No customers yet</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recentCustomers.map((c) => (
                <li key={c.id} className="flex items-center justify-between px-6 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                      {c.firstName[0]}{c.lastName[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {c.firstName} {c.lastName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {data.isPlatformAdmin && `${c.business.name} · `}
                        {c.email ?? c.phone ?? 'No contact'}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">{formatDate(c.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Business revenue table — platform admin only */}
      {data.isPlatformAdmin && data.businessStats.length > 0 && (
        <div className="card">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Business Revenue & Commission</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wide">
                  <th className="px-6 py-3 text-left font-medium">Business</th>
                  <th className="px-6 py-3 text-right font-medium">Customers</th>
                  <th className="px-6 py-3 text-right font-medium">Total Revenue</th>
                  <th className="px-6 py-3 text-right font-medium">Rate</th>
                  <th className="px-6 py-3 text-right font-medium">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.businessStats.map((b) => (
                  <tr key={b.id} className="table-row">
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900">{b.name}</p>
                      <p className="text-xs text-slate-500 capitalize">{b.type}</p>
                    </td>
                    <td className="px-6 py-3 text-right text-slate-700">{b._count.customers}</td>
                    <td className="px-6 py-3 text-right font-medium text-slate-900">{formatCurrency(b.revenue)}</td>
                    <td className="px-6 py-3 text-right text-slate-500">{(toNum(b.commissionRate) * 100).toFixed(1)}%</td>
                    <td className="px-6 py-3 text-right font-semibold text-emerald-700">{formatCurrency(b.commission)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td className="px-6 py-3 font-semibold text-slate-900" colSpan={2}>Total</td>
                  <td className="px-6 py-3 text-right font-bold text-slate-900">
                    {formatCurrency(data.businessStats.reduce((s, b) => s + b.revenue, 0))}
                  </td>
                  <td />
                  <td className="px-6 py-3 text-right font-bold text-emerald-700">
                    {formatCurrency(data.businessStats.reduce((s, b) => s + b.commission, 0))}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
