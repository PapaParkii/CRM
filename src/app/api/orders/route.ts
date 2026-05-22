import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const businessId = searchParams.get('businessId')
  const status = searchParams.get('status')

  const bizFilter =
    session.user.role === 'platform_admin'
      ? businessId ? { businessId } : {}
      : { businessId: session.user.businessId! }

  const orders = await prisma.order.findMany({
    where: { ...bizFilter, ...(status ? { status } : {}) },
    include: {
      customer: { select: { firstName: true, lastName: true } },
      staff: { select: { firstName: true, lastName: true } },
      business: { select: { name: true } },
      location: { select: { name: true } },
      orderItems: true,
      _count: { select: { orderItems: true } },
    },
    orderBy: { orderedAt: 'desc' },
    take: 100,
  })

  return NextResponse.json(orders)
}
