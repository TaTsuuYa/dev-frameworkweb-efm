export async function api(path, { method = 'GET', body, blob } = {}) {
  const token = localStorage.getItem('token')
  const isForm = body instanceof FormData
  const res = await fetch('/api' + path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && !isForm && { 'Content-Type': 'application/json' }),
    },
    body: isForm ? body : body && JSON.stringify(body),
  })
  if (res.status === 401 && token) {
    localStorage.removeItem('token')
    location.reload()
  }
  if (blob && res.ok) return res.blob()
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.message ?? `Erreur ${res.status}`)
  return data
}
