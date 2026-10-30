#!/usr/bin/env node
// Finds Claude Code and Codex on this computer and installs the usage line into the ones picked
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'

const CLAUDE_COMMANDS = ['claude plugin marketplace add bbabbico/usage-panel', 'claude plugin install usage-panel@usage-panel']
// Codex has no UI plugins, only these built-in status line items
const CODEX_ITEMS = ['model-with-reasoning', 'context-used', 'five-hour-limit', 'weekly-limit']
const STATUS_LINE = 'status_line = [' + CODEX_ITEMS.map((s) => '"' + s + '"').join(', ') + ']'

// Last line of the value that starts at lines[i], following a multi-line array to its "]"
// ponytail: counts brackets without parsing strings, fine for status_line's plain item names
function valueEnd(lines, i) {
  let depth = 0
  for (let j = i; j < lines.length; j++) {
    const text = (j === i ? lines[j].slice(lines[j].indexOf('=') + 1) : lines[j]).replace(/#.*/, '')
    for (const ch of text) depth += ch === '[' ? 1 : ch === ']' ? -1 : 0
    if (depth <= 0) return j
  }
  return lines.length - 1
}

// config.toml with tui.status_line set to ours, everything else kept as written
export function withStatusLine(toml) {
  const eol = toml.includes('\r\n') ? '\r\n' : '\n'
  const lines = toml === '' ? [] : toml.split(/\r?\n/)
  let table = ''
  let tuiHeader = -1
  let rootTuiKey = -1
  for (let i = 0; i < lines.length; i++) {
    const header = /^\s*(\[\[?)\s*([^\]]+?)\s*\]/.exec(lines[i])
    if (header) {
      table = header[1] === '[' ? header[2] : null
      if (table === 'tui') tuiHeader = i
      continue
    }
    if (table === '' && /^\s*tui\s*=/.test(lines[i])) {
      throw new Error('tui 가 인라인 테이블이라 자동으로 고칠 수 없어요. tui 에 ' + STATUS_LINE + ' 를 직접 넣어주세요.')
    }
    if (table === '' && /^\s*tui\s*\./.test(lines[i])) rootTuiKey = i
    const key = table === 'tui' ? /^\s*status_line\s*=/ : table === '' ? /^\s*tui\s*\.\s*status_line\s*=/ : null
    if (key?.test(lines[i])) {
      lines.splice(i, valueEnd(lines, i) - i + 1, (table === 'tui' ? '' : 'tui.') + STATUS_LINE)
      return lines.join(eol)
    }
  }
  if (tuiHeader >= 0) {
    lines.splice(tuiHeader + 1, 0, STATUS_LINE)
  } else if (rootTuiKey >= 0) {
    // tui.* keys at the root already define the table, so a [tui] header would be a duplicate
    lines.splice(rootTuiKey + 1, 0, 'tui.' + STATUS_LINE)
  } else {
    while (lines.length && lines.at(-1).trim() === '') lines.pop()
    if (lines.length) lines.push('')
    lines.push('[tui]', STATUS_LINE, '')
  }
  return lines.join(eol)
}

function run(command, stdio = 'inherit') {
  return spawnSync(command, { shell: true, stdio }).status === 0
}

function installClaude(hasCli) {
  if (hasCli) {
    run(CLAUDE_COMMANDS[0]) // fails harmlessly when the marketplace is already added
    if (run(CLAUDE_COMMANDS[1])) return console.log('설치했어요. Claude Code를 다시 열면 프롬프트 위에 보여요.')
  }
  console.log((hasCli ? '설치하지 못했어요.' : 'claude 명령을 찾지 못했어요.') + ' 터미널에서 직접 실행해주세요:')
  for (const c of CLAUDE_COMMANDS) console.log('  ' + c)
}

function installCodex(home) {
  const file = join(home, 'config.toml')
  const before = existsSync(file) ? readFileSync(file, 'utf8') : ''
  let after
  try {
    after = withStatusLine(before)
  } catch (err) {
    return console.log(err.message)
  }
  if (after === before) return console.log('이미 설정돼 있어요.')
  mkdirSync(home, { recursive: true })
  if (before) copyFileSync(file, file + '.bak')
  writeFileSync(file, after)
  console.log(file + ' 에 상태줄을 넣었어요' + (before ? ' (이전 파일: config.toml.bak)' : '') + '.')
  console.log('Codex CLI를 다시 열면 아래 상태줄에 보여요. 항목은 /statusline 으로 바꿀 수 있어요.')
}

function findAgents() {
  const claudeHome = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude')
  const codexHome = process.env.CODEX_HOME || join(homedir(), '.codex')
  const claudeCli = run('claude --version', 'ignore')
  return [
    { name: 'Claude Code', found: claudeCli || existsSync(claudeHome), install: () => installClaude(claudeCli) },
    { name: 'Codex', found: run('codex --version', 'ignore') || existsSync(codexHome), install: () => installCodex(codexHome) },
  ].filter((a) => a.found)
}

async function main() {
  const agents = findAgents()
  if (!agents.length) {
    console.log('Claude Code나 Codex를 찾지 못했어요.')
    process.exitCode = 1
    return
  }
  console.log('찾은 에이전트:')
  agents.forEach((a, i) => console.log(`  ${i + 1}) ${a.name}`))
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const answer = (await rl.question('설치할 번호 (예: 1,2 · 엔터 = 모두): ')).trim()
  rl.close()
  const picked = answer === '' ? agents : [...new Set(answer.split(/[\s,]+/))].map((n) => agents[Number(n) - 1]).filter(Boolean)
  if (!picked.length) return console.log('고른 에이전트가 없어요.')
  for (const a of picked) {
    console.log('\n[' + a.name + ']')
    a.install()
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main()
