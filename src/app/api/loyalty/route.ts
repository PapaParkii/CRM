import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const businessId = searchParams.get('businessId')

  const bizFilter =
    session.user.role === 'platform_admin'
      ? businessId ? { businessId } : {}
      : { businessId: session.user.businessId! }

  const accounts = await prisma.loyaltyAccount.findMany({
    where: bizFilter,
    include: {
      customer: { select: { firstName: true, lastName: true, email: true } },
      business: { select: { name: true } },
      transactions: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
    orderBy: { pointsLifetime: 'desc' },
  })

  return NextResponse.json(accounts)
}
