import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createSchema = z.object({
  businessId: z.string(),
  name: z.string().min(1),
  channel: z.string(),
  messageBody: z.string().min(1),
  scheduledAt: z.string().optional(),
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

  const campaigns = await prisma.campaign.findMany({
    where: bizFilter,
    include: {
      business: { select: { name: true } },
      _count: { select: { recipients: true } },
      recipients: {
        where: { status: 'sent' },
        select: { openedAt: true, clickedAt: true },
      },
    },
    orderBy: { sentAt: 'desc' },
  })

  return NextResponse.json(campaigns)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const data = createSchema.parse(body)

  const canAccess =
    session.user.role === 'platform_admin' || session.user.businessId === data.businessId

  if (!canAccess) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const campaign = await prisma.campaign.create({
    data: {
      ...data,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
    },
  })

  return NextResponse.json(campaign, { status: 201 })
}
