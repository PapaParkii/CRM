import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  type: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  timezone: z.string().optional(),
  active: z.boolean().optional(),
  commissionRate: z.number().min(0).max(1).optional(),
})

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const canAccess =
    session.user.role === 'platform_admin' || session.user.businessId === params.id

  if (!canAccess) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const business = await prisma.business.findUnique({
    where: { id: params.id },
    include: {
      locations: true,
      _count: { select: { customers: true, staff: true, appointments: true, orders: true } },
      payments: {
        where: { status: 'completed' },
        select: { amount: true, paidAt: true },
        orderBy: { paidAt: 'desc' },
        take: 50,
      },
    },
  })

  if (!business) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(business)
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const canEdit =
    session.user.role === 'platform_admin' ||
    (session.user.businessId === params.id && session.user.role === 'business_admin')

  if (!canEdit) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const data = updateSchema.parse(body)

  const business = await prisma.business.update({ where: { id: params.id }, data })
  return NextResponse.json(business)
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session || session.user.role !== 'platform_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await prisma.business.delete({ where: { id: params.id } })
  return new NextResponse(null, { status: 204 })
}
