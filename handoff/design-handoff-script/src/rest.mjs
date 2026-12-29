// Figma REST client: token header, an optional pinned file version, 429 back-off, batched
// node reads, and a recording so a run can be replayed offline (tests, parity checks).
const API = 'https://api.figma.com/v1/'

export function createRestClient({ token, fileKey, version = null, fetch: doFetch = globalThis.fetch, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), retries = 5, batchSize = 50, record = null }) {
  async function request(url, parse) {
    // The token goes to the Figma API only; rendered images are presigned links on another host.
    const init = url.startsWith(API) ? { headers: { 'X-Figma-Token': token } } : {}
    for (let attempt = 0; ; attempt += 1) {
      const response = await doFetch(url, init)
      if (response.status === 429 && attempt < retries) {
        // Figma's file endpoints are rate limited per minute; Retry-After is in seconds.
        const seconds = Number(response.headers.get('retry-after'))
        await sleep(Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 2 ** attempt * 1000)
        continue
      }
      if (!response.ok) {
        let reason = response.statusText
        try { const body = await response.json(); reason = body.message || body.err || reason } catch { /* not json */ }
        throw new Error(response.status + ' ' + url.replace(API, '').split('?')[0] + ': ' + reason)
      }
      return parse(response)
    }
  }

  async function get(path, params = {}) {
    const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== null).map(([key, value]) => [key, String(value)]))
    if (version && !query.has('version') && (path.startsWith('files/' + fileKey) || path.startsWith('images/' + fileKey)) && !/\/(versions|styles|components|component_sets)$/.test(path)) query.set('version', version)
    const url = API + path + (query.size ? '?' + query : '')
    const body = await request(url, (response) => response.json())
    if (record) record[url] = body
    return body
  }

  // Reads ids in batches (a long id list is refused, and each batch is one rate-limited request) and merges the answers.
  async function batched(path, ids, params, pick) {
    const unique = [...new Set(ids)]
    const merged = {}
    for (let index = 0; index < unique.length; index += batchSize) Object.assign(merged, pick(await get(path, { ids: unique.slice(index, index + batchSize).join(','), ...params })))
    return merged
  }
  // id → node entry (null for an id not in the file); another file's nodes when `inFile` is given (a library).
  const nodes = (ids, params = {}, inFile = fileKey) => batched('files/' + inFile + '/nodes', ids, params, (body) => body.nodes)
  // id → rendered image url (null when Figma could not render it).
  const images = (ids, params = {}) => batched('images/' + fileKey, ids, params, (body) => body.images ?? {})

  async function download(url) {
    const bytes = await request(url, async (response) => new Uint8Array(await response.arrayBuffer()))
    if (record) record[url] = { base64: Buffer.from(bytes).toString('base64') }
    return bytes
  }

  return { get, nodes, images, download }
}

// A fetch that answers from a recording made with createRestClient({ record }).
export function replayFetch(recording) {
  return async (url) => {
    const key = String(url)
    if (!(key in recording)) return new Response(JSON.stringify({ status: 404, err: 'not in the recording: ' + key }), { status: 404 })
    const body = recording[key]
    if (body && typeof body.base64 === 'string' && Object.keys(body).length === 1) return new Response(Buffer.from(body.base64, 'base64'), { status: 200 })
    return new Response(JSON.stringify(body), { status: 200 })
  }
}
