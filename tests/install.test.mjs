// node --test tests/install.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withStatusLine } from '../bin/install.mjs'

const LINE = 'status_line = ["model-with-reasoning", "context-used", "five-hour-limit", "weekly-limit"]'

test('a missing config gets a [tui] table', () => {
  assert.equal(withStatusLine(''), '[tui]\n' + LINE + '\n')
  assert.equal(withStatusLine('model = "x"\n'), 'model = "x"\n\n[tui]\n' + LINE + '\n')
})

test('an existing [tui] keeps its other keys', () => {
  assert.equal(withStatusLine('[tui]\ntheme = "a"\n'), '[tui]\n' + LINE + '\ntheme = "a"\n')
})

test('an existing status_line is replaced, even across lines', () => {
  const toml = '[tui]\nstatus_line = [\n  "current-dir", # here\n  "git-branch",\n]\ntheme = "a"\n'
  assert.equal(withStatusLine(toml), '[tui]\n' + LINE + '\ntheme = "a"\n')
})

test('status_line in other tables is left alone', () => {
  const toml = '[profiles.x]\nstatus_line = ["a"]\n[tui.notifications]\nx = 1\n'
  assert.equal(withStatusLine(toml), toml + '\n[tui]\n' + LINE + '\n')
})

test('root tui.* keys get a dotted key, not a second [tui]', () => {
  assert.equal(withStatusLine('tui.theme = "a"\n[x]\n'), 'tui.theme = "a"\ntui.' + LINE + '\n[x]\n')
  assert.equal(withStatusLine('tui.status_line = ["a"]\n'), 'tui.' + LINE + '\n')
})

test('running twice changes nothing and keeps CRLF', () => {
  const once = withStatusLine('[tui]\r\ntheme = "a"\r\n')
  assert.equal(once, '[tui]\r\n' + LINE + '\r\ntheme = "a"\r\n')
  assert.equal(withStatusLine(once), once)
})

test('an inline tui table is not touched', () => {
  assert.throws(() => withStatusLine('tui = { theme = "a" }\n'))
})
