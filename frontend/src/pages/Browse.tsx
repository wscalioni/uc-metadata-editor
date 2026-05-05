import { Database, RefreshCw, ShieldCheck, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'

import { fetchCatalogs, type Catalog, type CatalogsResponse } from '@/api/client'

export default function Browse() {
  const [data, setData] = useState<CatalogsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await fetchCatalogs())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="mx-auto max-w-4xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">UC Metadata Editor</h1>
          <p className="text-sm text-slate-500">Phase 1 — catalog list, on-behalf-of-user.</p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </header>

      {data && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm">
          <span className="text-slate-600">
            Signed in as <span className="font-medium text-slate-900">{data.user}</span>
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1 text-slate-600">
            {data.obo_token_present ? (
              <>
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> OBO token present
              </>
            ) : (
              <>
                <ShieldAlert className="h-4 w-4 text-amber-600" /> Local dev (no OBO token)
              </>
            )}
          </span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-600">
            Scope <span className="font-mono text-xs text-slate-900">{Array.isArray(data.scope) ? data.scope.join(',') : data.scope}</span>
          </span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-600">
            <span className="font-medium text-slate-900">{data.count}</span> catalogs visible
          </span>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <div className="font-medium">Failed to load catalogs</div>
          <div className="font-mono text-xs">{error}</div>
        </div>
      )}

      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-2 text-left font-medium text-slate-700">Name</th>
              <th className="px-4 py-2 text-left font-medium text-slate-700">Type</th>
              <th className="px-4 py-2 text-left font-medium text-slate-700">Owner</th>
              <th className="px-4 py-2 text-left font-medium text-slate-700">Comment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data?.catalogs.map((c: Catalog) => (
              <tr key={c.name} className="hover:bg-slate-50">
                <td className="px-4 py-2">
                  <span className="inline-flex items-center gap-2 font-medium text-slate-900">
                    <Database className="h-4 w-4 text-slate-400" />
                    {c.name}
                  </span>
                </td>
                <td className="px-4 py-2 text-slate-600">{c.catalog_type ?? ''}</td>
                <td className="px-4 py-2 text-slate-600">{c.owner ?? ''}</td>
                <td className="px-4 py-2 text-slate-500">{c.comment ?? ''}</td>
              </tr>
            ))}
            {!loading && data?.catalogs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  No catalogs visible to {data.user}. Confirm UC grants and re-run.
                </td>
              </tr>
            )}
            {loading && !data && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  Loading…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
