'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'

export default function NewBusinessPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const fd = new FormData(e.currentTarget)
    const body = {
      name: fd.get('name'),
      type: fd.get('type'),
      phone: fd.get('phone'),
      email: fd.get('email'),
      address: fd.get('address'),
      city: fd.get('city'),
      state: fd.get('state'),
      zip: fd.get('zip'),
      timezone: fd.get('timezone'),
      commissionRate: parseFloat(fd.get('commissionRate') as string) / 100,
    }

    const res = await fetch('/api/businesses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (res.ok) {
      const biz = await res.json()
      router.push(`/businesses/${biz.id}`)
    } else {
      const err = await res.json()
      setError(err.message ?? 'Failed to create business.')
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/businesses" className="btn-secondary py-1.5 px-3">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="page-title">Add Business</h1>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        <section>
          <h2 className="text-sm font-semibold text-slate-700 mb-4 uppercase tracking-wide">Business Info</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label" htmlFor="name">Business Name *</label>
              <input id="name" name="name" className="input" required placeholder="e.g. Glamour Studio" />
            </div>
            <div>
              <label className="label" htmlFor="type">Type *</label>
              <select id="type" name="type" className="input" required>
                <option value="">Select type</option>
                <option value="salon">Salon</option>
                <option value="restaurant">Restaurant</option>
                <option value="retail">Retail</option>
                <option value="spa">Spa</option>
                <option value="fitness">Fitness</option>
                <option value="healthcare">Healthcare</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="phone">Phone</label>
              <input id="phone" name="phone" className="input" placeholder="555-000-0000" />
            </div>
            <div className="col-span-2">
              <label className="label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" className="input" placeholder="contact@business.com" />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-slate-700 mb-4 uppercase tracking-wide">Address</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label" htmlFor="address">Street Address</label>
              <input id="address" name="address" className="input" placeholder="123 Main St" />
            </div>
            <div>
              <label className="label" htmlFor="city">City</label>
              <input id="city" name="city" className="input" placeholder="Austin" />
            </div>
            <div>
              <label className="label" htmlFor="state">State</label>
              <input id="state" name="state" className="input" placeholder="TX" maxLength={2} />
            </div>
            <div>
              <label className="label" htmlFor="zip">ZIP</label>
              <input id="zip" name="zip" className="input" placeholder="78701" />
            </div>
            <div>
              <label className="label" htmlFor="timezone">Timezone</label>
              <select id="timezone" name="timezone" className="input" defaultValue="America/New_York">
                <option value="America/New_York">Eastern</option>
                <option value="America/Chicago">Central</option>
                <option value="America/Denver">Mountain</option>
                <option value="America/Los_Angeles">Pacific</option>
              </select>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-slate-700 mb-4 uppercase tracking-wide">Commission</h2>
          <div className="max-w-xs">
            <label className="label" htmlFor="commissionRate">Commission Rate (%)</label>
            <input
              id="commissionRate"
              name="commissionRate"
              type="number"
              step="0.1"
              min="0"
              max="100"
              className="input"
              defaultValue="10"
            />
            <p className="text-xs text-slate-400 mt-1">Percentage of payment volume you earn from this business.</p>
          </div>
        </section>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Business
          </button>
          <Link href="/businesses" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  )
}
