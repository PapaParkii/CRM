import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createSchema = z.object({
  businessId: z.string(),
  locationId: z.string().optional(),
  customerId: z.string(),
  staffId: z.string().optional(),
  startTime: z.string(),
  endTime: z.string(),
  status: z.string().default('scheduled'),
  source: z.string().optional(),
  notes: z.string().optional(),
  services: z.array(z.object({ serviceId: z.string(), priceCharged: z.number(), qty: z.number().default(1) })).optional(),
})

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const businessId = searchParams.get('businessId')
  const status = searchParams.get('status')
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const bizFilter =
    session.user.role === 'platform_admin'
      ? businessId ? { businessId } : {}
      : { businessId: session.user.businessId! }

  const appointments = await prisma.appointment.findMany({
    where: {
      ...bizFilter,
      ...(status ? { status } : {}),
      ...(from || to
        ? { startTime: { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lte: new Date(to) } : {}) } }
        : {}),
    },
    include: {
      customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
      staff: { select: { firstName: true, lastName: true } },
      business: { select: { name: true } },
      location: { select: { name: true } },
      appointmentServices: { include: { service: { select: { name: true, price: true } } } },
    },
    orderBy: { startTime: 'desc' },
    take: 100,
  })

  return NextResponse.json(appointments)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const data = createSchema.parse(body)

  const canAccess =
    session.user.role === 'platform_admin' || session.user.businessId === data.businessId

  if (!canAccess) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { services, ...apptData } = data

  const appointment = await prisma.appointment.create({
    data: {
      ...apptData,
      startTime: new Date(apptData.startTime),
      endTime: new Date(apptData.endTime),
      ...(services && services.length > 0
        ? {
            appointmentServices: {
              create: services,
            },
          }
        : {}),
    },
    include: {
      customer: { select: { firstName: true, lastName: true } },
      appointmentServices: { include: { service: true } },
    },
  })

  return NextResponse.json(appointment, { status: 201 })
}
