import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createSchema = z.object({
  businessId: z.string(),
  locationId: z.string().optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  role: z.string().min(1),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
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

  const staff = await prisma.staff.findMany({
    where: bizFilter,
    include: {
      business: { select: { name: true } },
      location: { select: { name: true } },
      _count: { select: { appointments: true } },
    },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  })

  return NextResponse.json(staff)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const data = createSchema.parse(body)

  const canAccess =
    session.user.role === 'platform_admin' || session.user.businessId === data.businessId

  if (!canAccess) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const staff = await prisma.staff.create({
    data: { ...data, email: data.email || null },
  })

  return NextResponse.json(staff, { status: 201 })
}
