import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const customer = await prisma.customer.findUnique({
    where: { id: params.id },
    include: {
      business: { select: { name: true, commissionRate: true } },
      appointments: {
        include: {
          staff: { select: { firstName: true, lastName: true } },
          appointmentServices: { include: { service: { select: { name: true } } } },
        },
        orderBy: { startTime: 'desc' },
        take: 20,
      },
      orders: {
        include: { orderItems: true },
        orderBy: { orderedAt: 'desc' },
        take: 20,
      },
      payments: { orderBy: { paidAt: 'desc' }, take: 20 },
      loyaltyAccount: { include: { transactions: { orderBy: { createdAt: 'desc' }, take: 10 } } },
      reviews: { orderBy: { reviewedAt: 'desc' } },
    },
  })

  if (!customer) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const canAccess =
    session.user.role === 'platform_admin' ||
    session.user.businessId === customer.businessId

  if (!canAccess) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  return NextResponse.json(customer)
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const existing = await prisma.customer.findUnique({ where: { id: params.id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const canEdit =
    session.user.role === 'platform_admin' || session.user.businessId === existing.businessId

  if (!canEdit) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const customer = await prisma.customer.update({
    where: { id: params.id },
    data: {
      ...body,
      dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
    },
  })

  return NextResponse.json(customer)
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const existing = await prisma.customer.findUnique({ where: { id: params.id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const canDelete =
    session.user.role === 'platform_admin' ||
    (session.user.businessId === existing.businessId && session.user.role === 'business_admin')

  if (!canDelete) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await prisma.customer.delete({ where: { id: params.id } })
  return new NextResponse(null, { status: 204 })
}
