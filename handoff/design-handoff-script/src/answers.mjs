// How an answer flows back. Asks are answered in chat, through the agent (decision
// 2026-10-30-export-asks-never-block); the agent records each answer in a small ledger keyed by the
// ask's key, and every export reads it with `--answers <file>`. The script never writes the ledger:
// it is the agent's record of what the person said.
//
//   { "schema": "design-handoff-answers", "answers": {
//       "<ask key>": { "outcome": "accept-suggestion" | "code-side" | "figma-update", "answer": "…", "answeredAt": "…" } } }
//
// Per ask, the status says what a build does now — never a stop:
//   answered          — a build uses the answer (accept-suggestion: the suggestion; code-side: the
//                       answer, added in the codebase).
//   waiting on Figma  — the person will change Figma; the export still raises it, so a build uses the
//                       answer as a recorded assumption until a fresh export no longer asks.
//   assumed           — not answered; a build uses the suggestion as a recorded assumption.
//   open              — not answered and no suggestion; a build guesses nothing and reports it.
// An answered key the export no longer raises is closed: "resolved in Figma" for a figma-update, else
// "no longer asked".
import { readFileSync } from 'node:fs'

export const OUTCOMES = ['accept-suggestion', 'code-side', 'figma-update']

/** The ledger at `path`, checked: every answer names a known outcome, and any but accept-suggestion carries its text. */
export function readAnswers(path) {
  const ledger = JSON.parse(readFileSync(path, 'utf8'))
  return checkAnswers(ledger, path)
}

export function checkAnswers(ledger, label = 'answers') {
  if (ledger?.schema !== 'design-handoff-answers' || typeof ledger.answers !== 'object' || ledger.answers === null) {
    throw new Error(label + ' is not an answers ledger: expected { "schema": "design-handoff-answers", "answers": { "<ask key>": { "outcome", "answer" } } }')
  }
  for (const [key, entry] of Object.entries(ledger.answers)) {
    if (!OUTCOMES.includes(entry?.outcome)) throw new Error(label + ': ' + key + ' has outcome ' + JSON.stringify(entry?.outcome) + '; expected one of ' + OUTCOMES.join(', '))
    if (entry.outcome !== 'accept-suggestion' && !(typeof entry.answer === 'string' && entry.answer.trim())) throw new Error(label + ': ' + key + ' is ' + entry.outcome + ' and says nothing — give the answer the person gave')
  }
  return ledger
}

/**
 * @param {object[]} asks  this export's asks (`collectAsks`)
 * @param {object|null} ledger  a checked answers ledger, or null
 * @returns {{ asks: object[], closed: { key: string, outcome: string, answer: string|null, status: string }[] }}
 */
export function applyAnswers(asks, ledger) {
  const answers = ledger?.answers ?? {}
  const raised = new Set(asks.map((ask) => ask.key))
  const withStatus = asks.map((ask) => {
    const entry = answers[ask.key]
    if (!entry) return { ...ask, status: ask.suggested ? 'assumed' : 'open', answer: null }
    if (entry.outcome === 'accept-suggestion' && !ask.suggested && !entry.answer) return { ...ask, status: 'open', answer: null, answerProblem: 'accepted, but this ask has no suggestion to accept' }
    const answer = entry.outcome === 'accept-suggestion' ? (entry.answer || ask.suggested.answer) : entry.answer
    return { ...ask, outcome: entry.outcome, answer, status: entry.outcome === 'figma-update' ? 'waiting on Figma' : 'answered',
      ...(entry.outcome === 'figma-update' ? { figmaNote: figmaNote(ask, answer) } : {}) }
  })
  const closed = Object.entries(answers).filter(([key]) => !raised.has(key))
    .map(([key, entry]) => ({ key, outcome: entry.outcome, answer: entry.answer ?? null, status: entry.outcome === 'figma-update' ? 'resolved in Figma' : 'no longer asked' }))
  return { asks: withStatus, closed }
}

// The annotation text for the person to put on the layer in Figma: the answer, said where the build reads it.
const figmaNote = (ask, answer) => ask.code.startsWith('MOTION_') ? 'Motion: ' + answer : ask.code === 'PLACEHOLDER_COPY' ? 'Copy: ' + answer : answer

/** One status sentence for a brief line. */
export function statusText(ask) {
  if (ask.status === 'answered') return 'Status: answered (' + ask.outcome + ') — a build uses: ' + ask.answer + '.'
  if (ask.status === 'waiting on Figma') return 'Status: waiting on Figma — the person changes Figma (note to add: "' + ask.figmaNote + '"); until a fresh export no longer asks, a build uses the answer as a recorded assumption.'
  if (ask.status === 'assumed') return 'Status: assumed — a build uses the suggestion as a recorded assumption until it is answered.'
  return 'Status: open — no answer and no suggestion; a build guesses nothing and reports it' + (ask.answerProblem ? ' (' + ask.answerProblem + ')' : '') + '.'
}

/** Counts by status, for the command's summary line. */
export function statusCounts(asks, closed) {
  const count = (status) => asks.filter((ask) => ask.status === status).length
  return { answered: count('answered'), waiting: count('waiting on Figma'), assumed: count('assumed'), open: count('open'), closed: closed.length }
}
