export function cosImageUrl(fileName, baseUrl = import.meta.env?.VITE_COS_BASE_URL) {
  const base = new URL(baseUrl)
  if (!base.pathname.endsWith('/')) base.pathname += '/'
  return new URL(encodeURIComponent(fileName), base).href
}
