import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { toNum } from '@/lib/utils'

const createSchema = z.object({
  businessId: z.string(),
  customerId: z.string(),
  appointmentId: z.string().optional(),
  orderId: z.string().optional(),
  amount: z.number().positive(),
  method: z.string(),
  status: z.string().default('completed'),
  referenceId: z.string().optional(),
})

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const businessId = searchParams.get('businessId')

  const bizFilter =
    session.user.role === 'platform_admin'
      ? businessId ? { businessId } : {}
      : { businessId: session.user.businessId! }

  const payments = await prisma.payment.findMany({
    where: { ...bizFilter, status: 'completed' },
    include: {
      customer: { select: { firstName: true, lastName: true } },
      business: { select: { name: true, commissionRate: true } },
    },
    orderBy: { paidAt: 'desc' },
    take: 200,
  })

  const enriched = payments.map((p) => ({
    ...p,
    amount: toNum(p.amount),
    commissionEarned: toNum(p.amount) * toNum(p.business.commissionRate),
  }))

  return NextResponse.json(enriched)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const data = createSchema.parse(body)

  const canAccess =
    session.user.role === 'platform_admin' || session.user.businessId === data.businessId

  if (!canAccess) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const payment = await prisma.payment.create({ data })
  return NextResponse.json(payment, { status: 201 })
}
