// Runs the Design handoff plugin's built export code (design-handoff/code.js) against a host,
// exactly as Figma would: load the script, press the export button, wait for the output.
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const PLUGIN_CODE = new URL('../../design-handoff/code.js', import.meta.url)
let pluginCode = null

export function runPlugin(createHost, { code = (pluginCode ??= readFileSync(PLUGIN_CODE, 'utf8')) } = {}) {
  return new Promise((resolve, reject) => {
    let warnings = []
    const host = createHost((message) => {
      if (message.type === 'set-warnings') warnings = message.warnings
      if (message.type !== 'set-output') return
      // The plugin persists its snapshot synchronously right after posting; read on the next tick.
      queueMicrotask(() => message.error ? reject(new Error(message.text.replace(/^Error: /, ''))) : resolve({ markdown: message.text, json: message.jsonText, fileName: message.fileName, warnings }))
    })
    vm.runInNewContext(code, { figma: host, __html__: '', console }, { filename: 'design-handoff/code.js' })
    host.ui.onmessage({ type: 'action', id: 'brief', variables: true, runId: 1 })
  })
}
