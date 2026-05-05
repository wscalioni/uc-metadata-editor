export type Catalog = {
  name: string
  owner: string | null
  comment: string | null
  catalog_type: string | null
}

export type CatalogsResponse = {
  user: string
  obo_token_present: boolean
  scope: string | string[]
  count: number
  catalogs: Catalog[]
}

const BASE = '/api'

async function request<T>(path: string): Promise<T> {
  const resp = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
  })
  if (!resp.ok) {
    const body = await resp.text()
    throw new Error(`${resp.status}: ${body}`)
  }
  return resp.json()
}

export const fetchCatalogs = (): Promise<CatalogsResponse> => request<CatalogsResponse>('/browse/catalogs')

export const fetchHealth = (): Promise<{
  status: string
  app: string
  user: string
  obo_token_present: boolean
}> => request('/health')
