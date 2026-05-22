import { getServerSession } from 'next-auth'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatDate, statusBadge } from '@/lib/utils'
import { Megaphone } from 'lucide-react'

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: { businessId?: string }
}) {
  const session = await getServerSession(authOptions)
  const isPlatformAdmin = session?.user.role === 'platform_admin'

  const bizFilter = isPlatformAdmin
    ? searchParams.businessId ? { businessId: searchParams.businessId } : {}
    : { businessId: session!.user.businessId! }

  const campaigns = await prisma.campaign.findMany({
    where: bizFilter,
    include: {
      business: { select: { name: true } },
      _count: { select: { recipients: true } },
      recipients: { select: { openedAt: true, clickedAt: true, status: true } },
    },
    orderBy: [{ sentAt: 'desc' }, { scheduledAt: 'desc' }],
  })

  const businesses = isPlatformAdmin
    ? await prisma.business.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : []

  const CHANNEL_ICONS: Record<string, string> = {
    email: '📧',
    sms: '💬',
    push: '🔔',
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Campaigns</h1>
          <p className="text-sm text-slate-500 mt-0.5">{campaigns.length} campaigns</p>
        </div>
      </div>

      {isPlatformAdmin && (
        <form className="flex gap-3 mb-5">
          <select name="businessId" defaultValue={searchParams.businessId ?? ''} className="input max-w-xs">
            <option value="">All businesses</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button type="submit" className="btn-secondary">Filter</button>
        </form>
      )}

      {campaigns.length === 0 ? (
        <div className="card text-center py-16">
          <Megaphone className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-400">No campaigns yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {campaigns.map((c) => {
            const sent = c.recipients.filter((r) => r.status === 'sent').length
            const opened = c.recipients.filter((r) => r.openedAt).length
            const clicked = c.recipients.filter((r) => r.clickedAt).length
            const openRate = sent > 0 ? ((opened / sent) * 100).toFixed(1) : '—'
            const clickRate = sent > 0 ? ((clicked / sent) * 100).toFixed(1) : '—'

            return (
              <div key={c.id} className="card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-base">{CHANNEL_ICONS[c.channel] ?? '📢'}</span>
                      <h3 className="font-semibold text-slate-900 truncate">{c.name}</h3>
                      <span className={`badge ${statusBadge(c.status)}`}>{c.status}</span>
                    </div>
                    {isPlatformAdmin && (
                      <p className="text-xs text-slate-400 mb-2">{c.business.name}</p>
                    )}
                    <p className="text-sm text-slate-600 line-clamp-2">{c.messageBody}</p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="text-xs text-slate-400">
                      {c.sentAt ? `Sent ${formatDate(c.sentAt)}` : c.scheduledAt ? `Scheduled ${formatDate(c.scheduledAt)}` : 'Draft'}
                    </p>
                  </div>
                </div>

                {c.status === 'sent' && (
                  <div className="mt-4 flex gap-6 text-sm border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-xs text-slate-400">Recipients</p>
                      <p className="font-semibold text-slate-900">{c._count.recipients}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Sent</p>
                      <p className="font-semibold text-slate-900">{sent}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Open rate</p>
                      <p className="font-semibold text-slate-900">{openRate}%</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Click rate</p>
                      <p className="font-semibold text-slate-900">{clickRate}%</p>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
