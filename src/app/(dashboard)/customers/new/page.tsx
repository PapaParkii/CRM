'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useSession } from 'next-auth/react'

export default function NewCustomerPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [businesses, setBusinesses] = useState<{ id: string; name: string }[]>([])

  const isPlatformAdmin = session?.user?.role === 'platform_admin'

  useEffect(() => {
    if (isPlatformAdmin) {
      fetch('/api/businesses').then((r) => r.json()).then(setBusinesses)
    }
  }, [isPlatformAdmin])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const fd = new FormData(e.currentTarget)
    const body = {
      businessId: fd.get('businessId') || session?.user?.businessId,
      firstName: fd.get('firstName'),
      lastName: fd.get('lastName'),
      email: fd.get('email') || undefined,
      phone: fd.get('phone') || undefined,
      dateOfBirth: fd.get('dateOfBirth') || undefined,
      notes: fd.get('notes') || undefined,
    }

    const res = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (res.ok) {
      const customer = await res.json()
      router.push(`/customers/${customer.id}`)
    } else {
      setError('Failed to create customer.')
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/customers" className="btn-secondary py-1.5 px-3">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="page-title">Add Customer</h1>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        {isPlatformAdmin && (
          <div>
            <label className="label">Business *</label>
            <select name="businessId" className="input" required defaultValue={searchParams.get('businessId') ?? ''}>
              <option value="">Select a business</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">First Name *</label>
            <input name="firstName" className="input" required placeholder="Jane" />
          </div>
          <div>
            <label className="label">Last Name *</label>
            <input name="lastName" className="input" required placeholder="Smith" />
          </div>
          <div>
            <label className="label">Email</label>
            <input name="email" type="email" className="input" placeholder="jane@email.com" />
          </div>
          <div>
            <label className="label">Phone</label>
            <input name="phone" className="input" placeholder="555-000-0000" />
          </div>
          <div>
            <label className="label">Date of Birth</label>
            <input name="dateOfBirth" type="date" className="input" />
          </div>
        </div>

        <div>
          <label className="label">Notes</label>
          <textarea name="notes" className="input" rows={3} placeholder="Preferences, allergies, etc." />
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div className="flex gap-3">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Add Customer
          </button>
          <Link href="/customers" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  )
}
