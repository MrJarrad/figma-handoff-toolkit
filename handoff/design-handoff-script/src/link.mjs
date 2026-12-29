// A Figma design link names a file (or a branch of one) and, in node-id, one node.
// node-id uses "-" where the API uses ":" (4227-16271 → 4227:16271).
export function parseFigmaLink(link, { node = true } = {}) {
  let url
  try { url = new URL(link) } catch { throw new Error('not a Figma design link: ' + link) }
  const parts = url.pathname.split('/').filter(Boolean)
  if (!/(^|\.)figma\.com$/.test(url.hostname) || !['design', 'file'].includes(parts[0]) || !parts[1]) throw new Error('not a Figma design link: ' + link)
  const fileKey = parts[2] === 'branch' && parts[3] ? parts[3] : parts[1]
  const nodeParam = url.searchParams.get('node-id')
  if (!nodeParam && !node) return { fileKey, nodeId: null }
  if (!nodeParam) throw new Error('the link has no node-id; copy the link with the layer selected (right-click → Copy link to selection)')
  return { fileKey, nodeId: nodeParam.replace(/-/g, ':') }
}
