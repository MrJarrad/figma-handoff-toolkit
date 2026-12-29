#!/usr/bin/env node
import { main } from '../src/cli.mjs'

main(process.argv.slice(2), { log: (line) => console.error(line) }).catch((error) => {
  console.error('design-handoff: ' + error.message)
  process.exit(1)
})
