import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatCurrency, toNum } from '@/lib/utils'
import { Package } from 'lucide-react'

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: { businessId?: string }
}) {
  const session = await getServerSession(authOptions)
  const isPlatformAdmin = session?.user.role === 'platform_admin'

  const bizFilter = isPlatformAdmin
    ? searchParams.businessId ? { businessId: searchParams.businessId } : {}
    : { businessId: session!.user.businessId! }

  const products = await prisma.product.findMany({
    where: bizFilter,
    include: {
      business: { select: { name: true } },
      _count: { select: { orderItems: true } },
    },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  })

  const businesses = isPlatformAdmin
    ? await prisma.business.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="text-sm text-slate-500 mt-0.5">{products.length} products</p>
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

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wide bg-slate-50">
                <th className="px-6 py-3 text-left font-medium">Product</th>
                {isPlatformAdmin && <th className="px-6 py-3 text-left font-medium">Business</th>}
                <th className="px-6 py-3 text-left font-medium">Category</th>
                <th className="px-6 py-3 text-left font-medium">SKU</th>
                <th className="px-6 py-3 text-right font-medium">Price</th>
                <th className="px-6 py-3 text-right font-medium">Stock</th>
                <th className="px-6 py-3 text-right font-medium">Orders</th>
                <th className="px-6 py-3 text-center font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="table-row">
                  <td className="px-6 py-3 font-medium text-slate-900">{p.name}</td>
                  {isPlatformAdmin && (
                    <td className="px-6 py-3 text-xs text-slate-500">{p.business.name}</td>
                  )}
                  <td className="px-6 py-3 text-slate-600">{p.category ?? '—'}</td>
                  <td className="px-6 py-3 font-mono text-xs text-slate-500">{p.sku ?? '—'}</td>
                  <td className="px-6 py-3 text-right font-semibold">{formatCurrency(toNum(p.price))}</td>
                  <td className="px-6 py-3 text-right">
                    {p.trackInventory ? (
                      <span className={`badge ${p.stockQty > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {p.stockQty}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-right text-slate-600">{p._count.orderItems}</td>
                  <td className="px-6 py-3 text-center">
                    <span className={`badge ${p.active ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>
                      {p.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {products.length === 0 && (
            <div className="text-center py-12">
              <Package className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No products found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
