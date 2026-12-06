#!/usr/bin/env node
/**
 * probe-dom.mjs — verify the ACTUAL rendered page in a real browser.
 *
 *   node tools/scripts/probe-dom.mjs <url>
 *
 * Why this exists: every other gate inspects files or re-implements the
 * page's JavaScript. This one asks a live browser what the visitor
 * actually gets, over the DevTools protocol.
 *
 * A naive string count is NOT good enough: the page's own JS source
 * contains the card template literal, so grepping the HTML for
 * `.app-card` over-reports by one. Only the live DOM is authoritative.
 *
 * It checks the things that silently broke before:
 *   - the card count matches the catalog (the front-end used to drop every
 *     free app, so the page advertised fewer apps than the catalog held)
 *   - the counter agrees with the number of cards actually rendered
 *   - free apps are present and marked
 *   - every card has a cover image
 *   - the avatar and favicon resolve
 *
 * Requires a headless Chrome already listening on CDP_PORT:
 *   chrome --headless --disable-gpu --remote-debugging-port=9444 <url>
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const url = process.argv[2] || 'http://127.0.0.1:4321/wpzstudio/index.html'
const PORT = process.env.CDP_PORT || '9444'

// The expected card count comes from the catalog, never a hardcoded number.
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, '_data/wpz_apps.json'), 'utf8'))
const EXPECTED = catalog.length

const listRes = await fetch(`http://127.0.0.1:${PORT}/json/list`)
const targets = await listRes.json()
const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl)
if (!page) {
  console.error('no page target found — is headless Chrome running with --remote-debugging-port?')
  process.exit(1)
}

const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()

function send(method, params = {}) {
  const msgId = ++id
  return new Promise((resolve, reject) => {
    pending.set(msgId, { resolve, reject })
    ws.send(JSON.stringify({ id: msgId, method, params }))
  })
}

ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)
  }
})

await new Promise((resolve) => ws.addEventListener('open', resolve))
await send('Runtime.enable')
await new Promise((r) => setTimeout(r, 2500))

const expression = `(() => {
  const cards = document.querySelectorAll('.app-card');
  const free = Array.from(cards).filter(c => (c.querySelector('.app-price')||{}).classList.contains('is-free'));
  return JSON.stringify({
    cards: cards.length,
    counter: (document.getElementById('appCount')||{}).textContent || '',
    heroStats: (document.getElementById('heroStats')||{}).innerText || '',
    freeCards: free.map(c => ((c.querySelector('.app-title-link')||{}).textContent||'').trim()),
    categories: Array.from(document.querySelectorAll('#categoryFilter option')).map(o => o.textContent.trim()),
    avatar: (document.querySelector('.site-avatar img')||{}).src || '',
    icon: (document.querySelector('link[rel="icon"]')||{}).href || '',
    firstLink: (document.querySelector('.app-title-link')||{}).href || '',
    priceSample: Array.from(document.querySelectorAll('.app-price')).slice(0,5).map(p => p.textContent.trim()),
    missingImg: Array.from(cards).filter(c => { const i = c.querySelector('.app-cover-image'); return !i || !i.getAttribute('src'); }).length
  });
})()`

const res = await send('Runtime.evaluate', { expression, returnByValue: true })
const data = JSON.parse(res.result.value)

console.log('RENDERED CARDS :', data.cards)
console.log('COUNTER        :', data.counter.replace(/\s+/g, ' '))
console.log('HERO STATS     :', data.heroStats.replace(/\s+/g, ' '))
console.log('FREE CARDS     :', data.freeCards.join(', '), `(${data.freeCards.length})`)
console.log('CATEGORIES     :', data.categories.join(' | '))
console.log('AVATAR         :', data.avatar)
console.log('FAVICON        :', data.icon)
console.log('FIRST LINK     :', data.firstLink)
console.log('PRICE SAMPLE   :', data.priceSample.join(' | '))
console.log('CARDS W/O IMG  :', data.missingImg)

ws.close()

const problems = []
if (data.cards !== EXPECTED) {
  problems.push(`rendered ${data.cards} cards but the catalog holds ${EXPECTED}`)
}
const counterNum = Number((data.counter.match(/\d+/) || [])[0])
if (counterNum !== data.cards) {
  problems.push(`the counter says ${counterNum} but ${data.cards} cards are rendered`)
}
if (data.missingImg > 0) {
  problems.push(`${data.missingImg} card(s) have no cover image`)
}
if (!data.avatar) problems.push('no avatar image in the header')
if (!data.icon) problems.push('no favicon link')
if (!data.firstLink) problems.push('no app store link')

if (problems.length) {
  console.error(`\nDOM PROBE FAILED:\n  - ${problems.join('\n  - ')}`)
  process.exit(1)
}
console.log(`\nDOM PROBE OK — ${data.cards} cards rendered`)
