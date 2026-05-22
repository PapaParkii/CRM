'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useSession } from 'next-auth/react'

export default function NewAppointmentPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [businesses, setBusinesses] = useState<{ id: string; name: string }[]>([])
  const [selectedBizId, setSelectedBizId] = useState('')
  const [customers, setCustomers] = useState<{ id: string; firstName: string; lastName: string }[]>([])
  const [staff, setStaff] = useState<{ id: string; firstName: string; lastName: string }[]>([])
  const [services, setServices] = useState<{ id: string; name: string; price: number; durationMins: number }[]>([])

  const isPlatformAdmin = session?.user?.role === 'platform_admin'
  const bizId = isPlatformAdmin ? selectedBizId : (session?.user?.businessId ?? '')

  useEffect(() => {
    if (isPlatformAdmin) {
      fetch('/api/businesses').then((r) => r.json()).then(setBusinesses)
    }
  }, [isPlatformAdmin])

  useEffect(() => {
    if (!bizId) return
    Promise.all([
      fetch(`/api/customers?businessId=${bizId}`).then((r) => r.json()),
      fetch(`/api/staff?businessId=${bizId}`).then((r) => r.json()),
      fetch(`/api/services?businessId=${bizId}`).then((r) => r.json()),
    ]).then(([c, s, sv]) => {
      setCustomers(c)
      setStaff(s)
      setServices(sv)
    })
  }, [bizId])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const fd = new FormData(e.currentTarget)
    const startTime = fd.get('startTime') as string
    const serviceId = fd.get('serviceId') as string
    const selectedService = services.find((s) => s.id === serviceId)
    const start = new Date(startTime)
    const end = new Date(start.getTime() + (selectedService?.durationMins ?? 60) * 60000)

    const body = {
      businessId: bizId,
      customerId: fd.get('customerId'),
      staffId: fd.get('staffId') || undefined,
      startTime,
      endTime: end.toISOString(),
      status: fd.get('status'),
      source: fd.get('source') || undefined,
      notes: fd.get('notes') || undefined,
      services: serviceId && selectedService
        ? [{ serviceId, priceCharged: selectedService.price, qty: 1 }]
        : [],
    }

    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (res.ok) {
      router.push('/appointments')
    } else {
      setError('Failed to create appointment.')
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/appointments" className="btn-secondary py-1.5 px-3">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="page-title">New Appointment</h1>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        {isPlatformAdmin && (
          <div>
            <label className="label">Business *</label>
            <select
              name="businessId"
              className="input"
              required
              value={selectedBizId}
              onChange={(e) => setSelectedBizId(e.target.value)}
            >
              <option value="">Select a business</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Customer *</label>
            <select name="customerId" className="input" required disabled={!bizId}>
              <option value="">Select customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Staff</label>
            <select name="staffId" className="input" disabled={!bizId}>
              <option value="">Unassigned</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Service</label>
            <select name="serviceId" className="input" disabled={!bizId}>
              <option value="">No service</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name} — ${s.price} ({s.durationMins}min)</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Start Time *</label>
            <input name="startTime" type="datetime-local" className="input" required />
          </div>

          <div>
            <label className="label">Status</label>
            <select name="status" className="input" defaultValue="scheduled">
              <option value="scheduled">Scheduled</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="label">Source</label>
            <select name="source" className="input">
              <option value="">—</option>
              <option value="phone">Phone</option>
              <option value="walk_in">Walk-in</option>
              <option value="online">Online</option>
              <option value="referral">Referral</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Notes</label>
          <textarea name="notes" className="input" rows={2} />
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div className="flex gap-3">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Appointment
          </button>
          <Link href="/appointments" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  )
}
