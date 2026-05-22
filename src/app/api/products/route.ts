import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createSchema = z.object({
  businessId: z.string(),
  name: z.string().min(1),
  category: z.string().optional(),
  sku: z.string().optional(),
  price: z.number().positive(),
  stockQty: z.number().int().default(0),
  trackInventory: z.boolean().default(true),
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

  const products = await prisma.product.findMany({
    where: { ...bizFilter, active: true },
    include: { business: { select: { name: true } } },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  })

  return NextResponse.json(products)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const data = createSchema.parse(body)

  const canAccess =
    session.user.role === 'platform_admin' || session.user.businessId === data.businessId

  if (!canAccess) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const product = await prisma.product.create({ data })
  return NextResponse.json(product, { status: 201 })
}
