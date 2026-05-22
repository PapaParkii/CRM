import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { toNum } from '@/lib/utils'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const isPlatformAdmin = session.user.role === 'platform_admin'
  const bizFilter = isPlatformAdmin ? {} : { businessId: session.user.businessId! }

  const [
    businessCount,
    customerCount,
    appointmentCount,
    payments,
    upcomingAppointments,
    recentCustomers,
    businesses,
  ] = await Promise.all([
    prisma.business.count({ where: isPlatformAdmin ? { active: true } : { id: session.user.businessId! } }),
    prisma.customer.count({ where: bizFilter }),
    prisma.appointment.count({ where: bizFilter }),
    prisma.payment.findMany({
      where: { ...bizFilter, status: 'completed' },
      include: { business: { select: { commissionRate: true, name: true } } },
    }),
    prisma.appointment.findMany({
      where: {
        ...bizFilter,
        startTime: { gte: new Date() },
        status: { in: ['scheduled', 'confirmed'] },
      },
      include: {
        customer: { select: { firstName: true, lastName: true } },
        business: { select: { name: true } },
        staff: { select: { firstName: true, lastName: true } },
      },
      orderBy: { startTime: 'asc' },
      take: 5,
    }),
    prisma.customer.findMany({
      where: bizFilter,
      orderBy: { createdAt: 'desc' },
      include: { business: { select: { name: true } } },
      take: 5,
    }),
    isPlatformAdmin
      ? prisma.business.findMany({
          where: { active: true },
          include: {
            _count: { select: { customers: true, appointments: true } },
            payments: { where: { status: 'completed' }, select: { amount: true } },
          },
          orderBy: { name: 'asc' },
        })
      : [],
  ])

  const totalRevenue = payments.reduce((sum, p) => sum + toNum(p.amount), 0)
  const totalCommission = payments.reduce(
    (sum, p) => sum + toNum(p.amount) * toNum(p.business.commissionRate),
    0
  )

  const businessStats = businesses.map((b) => {
    const revenue = b.payments.reduce((sum: number, p) => sum + toNum(p.amount), 0)
    const commission = revenue * toNum(b.commissionRate)
    return {
      id: b.id,
      name: b.name,
      type: b.type,
      active: b.active,
      commissionRate: toNum(b.commissionRate),
      customerCount: b._count.customers,
      appointmentCount: b._count.appointments,
      revenue,
      commission,
    }
  })

  return NextResponse.json({
    businessCount,
    customerCount,
    appointmentCount,
    totalRevenue,
    totalCommission,
    upcomingAppointments,
    recentCustomers,
    businessStats,
  })
}
