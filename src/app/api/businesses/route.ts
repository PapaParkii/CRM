import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  timezone: z.string().default('America/New_York'),
  commissionRate: z.number().min(0).max(1).default(0.1),
})

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? ''

  const where = {
    ...(session.user.role !== 'platform_admin' ? { id: session.user.businessId! } : {}),
    ...(search ? { name: { contains: search, mode: 'insensitive' as const } } : {}),
  }

  const businesses = await prisma.business.findMany({
    where,
    include: {
      _count: { select: { customers: true, staff: true, appointments: true } },
      payments: { where: { status: 'completed' }, select: { amount: true } },
    },
    orderBy: { name: 'asc' },
  })

  return NextResponse.json(businesses)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session || session.user.role !== 'platform_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const data = createSchema.parse(body)

  const business = await prisma.business.create({ data })
  return NextResponse.json(business, { status: 201 })
}
