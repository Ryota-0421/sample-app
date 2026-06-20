#!/usr/bin/env bun
/**
 * Claude Code transcript aggregator.
 *
 * Scans ~/.claude/projects/<project-slug>/*.jsonl across ALL projects,
 * filters events to the last N days (default 30), and emits a JSON summary
 * for the analyze-claude-usage skill to render into Markdown.
 *
 * Usage:
 *   bun run .claude/skills/analyze-claude-usage/scripts/aggregate.ts \
 *     --days 30 --out /tmp/claude-usage-2026-05-29.json
 */

import { execSync } from 'node:child_process'
import { readdir, stat, writeFile } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { homedir, hostname, userInfo } from 'node:os'
import { join } from 'node:path'

type Args = { days: number; out: string; planCostUsd: number; planName: string }

type ModelPricing = {
  input: number
  output: number
  cacheRead: number
  cacheWrite5m: number
  cacheWrite1h: number
}

// USD per 1M tokens, standard tier, ≤200K input (Q1 2026).
// Opus 4.7 / Sonnet 4.6 / Haiku 4.5 are the latest as of session knowledge cutoff.
const PRICING = {
  opus: {
    input: 15,
    output: 75,
    cacheRead: 1.5,
    cacheWrite5m: 18.75,
    cacheWrite1h: 30,
  },
  sonnet: {
    input: 3,
    output: 15,
    cacheRead: 0.3,
    cacheWrite5m: 3.75,
    cacheWrite1h: 6,
  },
  haiku: {
    input: 1,
    output: 5,
    cacheRead: 0.1,
    cacheWrite5m: 1.25,
    cacheWrite1h: 2,
  },
} as const satisfies Record<string, ModelPricing>

type PricingKey = keyof typeof PRICING

function detectPricingKey(model: string): PricingKey | undefined {
  const m = model.toLowerCase()
  if (m.includes('opus')) return 'opus'
  if (m.includes('sonnet')) return 'sonnet'
  if (m.includes('haiku')) return 'haiku'
  return undefined
}

type ModelUsageAcc = {
  model: string
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheCreation5mTokens: number
  cacheCreation1hTokens: number
  estimatedUsd: number
  requests: number
}

type AnthropicUsage = {
  input_tokens?: number
  output_tokens?: number
  cache_read_input_tokens?: number
  cache_creation_input_tokens?: number
  cache_creation?: {
    ephemeral_5m_input_tokens?: number
    ephemeral_1h_input_tokens?: number
  }
}

type ToolUse = {
  type: 'tool_use'
  name: string
  input?: Record<string, unknown>
}

type ContentItem =
  | ToolUse
  | { type: 'text'; text?: string }
  | { type: 'thinking'; thinking?: string }
  | { type: string; [k: string]: unknown }

type AssistantEvent = {
  type: 'assistant'
  message?: {
    content?: ContentItem[]
    model?: string
    usage?: AnthropicUsage
  }
  timestamp?: string
  sessionId?: string
  cwd?: string
}

type UserEvent = {
  type: 'user'
  message?: { role: string; content: string | ContentItem[] }
  timestamp?: string
  sessionId?: string
  cwd?: string
}

type AnyEvent = AssistantEvent | UserEvent | { type: string; [k: string]: unknown }

const STUMBLE_PATTERNS: RegExp[] = [
  /違う/,
  /ちがう/,
  /そうじゃない/,
  /やり直/,
  /やめて/,
  /止めて/,
  /戻して/,
  /いやそう/,
  /じゃなくて/,
  /待って/,
  /キャンセル/,
  /wrong/i,
  /\bnot (that|like)\b/i,
  /\bstop\b/i,
  /\bredo\b/i,
  /\bundo\b/i,
]

function parseArgs(argv: string[]): Args {
  const today = new Date().toISOString().slice(0, 10)
  let days = 30
  let out = `/tmp/claude-usage-${today}.json`
  // Default to Claude Max 20x ($200/month). Override via --plan-cost or --plan.
  let planCostUsd = 200
  let planName = 'Max 20x ($200/month)'
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--days') days = Number(argv[++i])
    else if (argv[i] === '--out') out = argv[++i]
    else if (argv[i] === '--plan-cost') planCostUsd = Number(argv[++i])
    else if (argv[i] === '--plan') {
      const v = argv[++i]
      if (v === 'pro') {
        planCostUsd = 20
        planName = 'Pro ($20/month)'
      } else if (v === 'max5') {
        planCostUsd = 100
        planName = 'Max 5x ($100/month)'
      } else if (v === 'max20') {
        planCostUsd = 200
        planName = 'Max 20x ($200/month)'
      } else {
        planName = `custom (${v})`
      }
    }
  }
  if (!Number.isFinite(days) || days <= 0) days = 30
  if (!Number.isFinite(planCostUsd) || planCostUsd <= 0) planCostUsd = 200
  return { days, out, planCostUsd, planName }
}

/**
 * Try to recover the original cwd from the project slug.
 * Claude Code encodes "/Users/foo/bar" as "-Users-foo-bar".
 * We reverse it best-effort.
 */
function decodeProjectSlug(slug: string): string {
  if (!slug.startsWith('-')) return slug
  return slug.replace(/^-/, '/').replace(/-/g, '/')
}

/**
 * Extract a slash command name from a user message.
 *
 * Claude Code wraps typed slash commands as:
 *   <command-name>/foo</command-name>
 * so that is the primary signal. We also accept a bare leading "/foo"
 * (and reject Mac absolute paths like "/Users/..." via lowercase guard).
 */
function extractSlashCommand(content: string): string | null {
  const tagMatch = content.match(
    /<command-name>\/?([a-z][a-z0-9_:-]{1,60})<\/command-name>/i,
  )
  if (tagMatch) return tagMatch[1].toLowerCase()

  const trimmed = content.trim()
  if (!trimmed.startsWith('/')) return null
  const m = trimmed.match(/^\/([a-z][a-z0-9_:-]{1,40})(?:\s|$)/)
  return m ? m[1] : null
}

type Grade = 'S' | 'A' | 'B' | 'C' | 'D' | 'N/A'

type ScoreCard = {
  key: string
  label: string
  value: number
  unit: string
  formula: string
  grade: Grade
  numericScore: number // S=5, A=4, B=3, C=2, D=1, N/A=0
  thresholds: string
  raw: Record<string, number>
}

const GRADE_TO_NUM = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
  'N/A': 0,
} as const satisfies Record<Grade, number>

function gradeHigherIsBetter(
  value: number,
  t: { s: number; a: number; b: number; c: number },
): Grade {
  if (value >= t.s) return 'S'
  if (value >= t.a) return 'A'
  if (value >= t.b) return 'B'
  if (value >= t.c) return 'C'
  return 'D'
}

function gradeLowerIsBetter(
  value: number,
  t: { s: number; a: number; b: number; c: number },
): Grade {
  if (value <= t.s) return 'S'
  if (value <= t.a) return 'A'
  if (value <= t.b) return 'B'
  if (value <= t.c) return 'C'
  return 'D'
}

type ScoreInput = {
  sessions: number
  userMessages: number
  toolUses: number
  implicitSkills: number
  explicitSlash: number
  stumbles: number
  bash: number
  edit: number
  write: number
  agent: number
  taskCreate: number
  taskUpdate: number
  estimatedUsd: number
  planCostUsdForWindow: number
}

function buildScoreCards(s: ScoreInput): ScoreCard[] {
  const safeDiv = (a: number, b: number): number => (b === 0 ? 0 : a / b)
  const implicitPerSession = safeDiv(s.implicitSkills, s.sessions)
  const explicitPerSession = safeDiv(s.explicitSlash, s.sessions)
  const manualTools = s.bash + s.edit + s.write
  const manualPct = safeDiv(manualTools, s.toolUses) * 100
  const agentPerSession = safeDiv(s.agent, s.sessions)
  const taskOpsPerSession = safeDiv(s.taskCreate + s.taskUpdate, s.sessions)
  const stumblePct = safeDiv(s.stumbles, s.userMessages) * 100

  const cards: ScoreCard[] = [
    {
      key: 'implicitSkillActivation',
      label: '暗黙skill発動',
      value: implicitPerSession,
      unit: '回/session',
      formula:
        '暗黙skill発動回数 (Skillツール経由のClaude自動起動) / セッション数',
      grade:
        s.sessions === 0
          ? 'N/A'
          : gradeHigherIsBetter(implicitPerSession, {
              s: 1.5,
              a: 0.7,
              b: 0.3,
              c: 0.1,
            }),
      numericScore: 0,
      thresholds: 'S≥1.5 / A≥0.7 / B≥0.3 / C≥0.1 / D<0.1',
      raw: { implicit: s.implicitSkills, sessions: s.sessions },
    },
    {
      key: 'explicitSlashUsage',
      label: '明示slash command起動',
      value: explicitPerSession,
      unit: '回/session',
      formula:
        '明示slash command (ユーザーが /skill と入力) / セッション数',
      grade:
        s.sessions === 0
          ? 'N/A'
          : gradeHigherIsBetter(explicitPerSession, {
              s: 1.5,
              a: 0.7,
              b: 0.3,
              c: 0.1,
            }),
      numericScore: 0,
      thresholds: 'S≥1.5 / A≥0.7 / B≥0.3 / C≥0.1 / D<0.1',
      raw: { explicit: s.explicitSlash, sessions: s.sessions },
    },
    {
      key: 'manualWork',
      label: '手作業密度（逆指標）',
      value: manualPct,
      unit: '%',
      formula: '(Bash + Edit + Write) / 全ツール呼び出し ※低いほど良い',
      grade:
        s.toolUses === 0
          ? 'N/A'
          : gradeLowerIsBetter(manualPct, {
              s: 50,
              a: 60,
              b: 70,
              c: 85,
            }),
      numericScore: 0,
      thresholds: 'S≤50% / A≤60% / B≤70% / C≤85% / D>85%',
      raw: { manualTools, totalToolUses: s.toolUses },
    },
    {
      key: 'agentDelegation',
      label: 'エージェント委譲',
      value: agentPerSession,
      unit: '回/session',
      formula: 'Agentツール呼び出し回数 / セッション数',
      grade:
        s.sessions === 0
          ? 'N/A'
          : gradeHigherIsBetter(agentPerSession, {
              s: 5,
              a: 2,
              b: 0.7,
              c: 0.2,
            }),
      numericScore: 0,
      thresholds: 'S≥5 / A≥2 / B≥0.7 / C≥0.2 / D<0.2',
      raw: { agentCalls: s.agent, sessions: s.sessions },
    },
    {
      key: 'taskHygiene',
      label: 'タスク管理',
      value: taskOpsPerSession,
      unit: '回/session',
      formula: '(TaskCreate + TaskUpdate) / セッション数',
      grade:
        s.sessions === 0
          ? 'N/A'
          : gradeHigherIsBetter(taskOpsPerSession, {
              s: 6,
              a: 3,
              b: 1,
              c: 0.3,
            }),
      numericScore: 0,
      thresholds: 'S≥6 / A≥3 / B≥1 / C≥0.3 / D<0.3',
      raw: {
        taskCreate: s.taskCreate,
        taskUpdate: s.taskUpdate,
        sessions: s.sessions,
      },
    },
    {
      key: 'stumbleRate',
      label: '躓き率（逆指標）',
      value: stumblePct,
      unit: '%',
      formula: '修正系発話 / 全ユーザー発話 ※低いほど良い',
      grade:
        s.userMessages === 0
          ? 'N/A'
          : gradeLowerIsBetter(stumblePct, {
              s: 0.3,
              a: 0.7,
              b: 1.5,
              c: 3,
            }),
      numericScore: 0,
      thresholds: 'S≤0.3% / A≤0.7% / B≤1.5% / C≤3% / D>3%',
      raw: { stumbles: s.stumbles, userMessages: s.userMessages },
    },
    {
      key: 'costEfficiency',
      label: 'コスト効率（プラン回収率）',
      value: safeDiv(s.estimatedUsd, s.planCostUsdForWindow),
      unit: 'x',
      formula:
        'API 等価コスト ÷ プラン代（期間按分）。1.0 で損益分岐、10x なら 10 倍お得',
      grade:
        s.planCostUsdForWindow === 0
          ? 'N/A'
          : gradeHigherIsBetter(
              safeDiv(s.estimatedUsd, s.planCostUsdForWindow),
              { s: 10, a: 5, b: 2, c: 1 },
            ),
      numericScore: 0,
      thresholds: 'S≥10x / A≥5x / B≥2x / C≥1x（損益分岐）/ D<1x',
      raw: {
        estimatedUsd: s.estimatedUsd,
        planCostUsdForWindow: s.planCostUsdForWindow,
      },
    },
  ]

  for (const c of cards) c.numericScore = GRADE_TO_NUM[c.grade]
  return cards
}

function overallGrade(cards: ScoreCard[]): {
  grade: Grade
  averageNumeric: number
  scored: number
} {
  const scored = cards.filter((c) => c.grade !== 'N/A')
  if (scored.length === 0)
    return { grade: 'N/A', averageNumeric: 0, scored: 0 }
  const avg =
    scored.reduce((a, c) => a + c.numericScore, 0) / scored.length
  let grade: Grade = 'D'
  if (avg >= 4.5) grade = 'S'
  else if (avg >= 3.5) grade = 'A'
  else if (avg >= 2.5) grade = 'B'
  else if (avg >= 1.5) grade = 'C'
  return { grade, averageNumeric: avg, scored: scored.length }
}

type Identity = {
  systemUser: string
  hostname: string
  gitUserName?: string
  gitUserEmail?: string
  gitGlobalUserName?: string
  gitGlobalUserEmail?: string
  cwd: string
}

function safeExec(cmd: string, cwd?: string): string | undefined {
  try {
    return execSync(cmd, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim()
  } catch {
    return undefined
  }
}

function detectIdentity(cwd: string): Identity {
  return {
    systemUser: userInfo().username,
    hostname: hostname(),
    gitUserName: safeExec('git config user.name', cwd),
    gitUserEmail: safeExec('git config user.email', cwd),
    gitGlobalUserName: safeExec('git config --global user.name'),
    gitGlobalUserEmail: safeExec('git config --global user.email'),
    cwd,
  }
}

async function listAvailableSkills(cwd: string): Promise<string[]> {
  const dirs = [
    join(homedir(), '.claude', 'skills'),
    join(cwd, '.claude', 'skills'),
  ]
  const out = new Set<string>()
  for (const dir of dirs) {
    try {
      const entries = await readdir(dir, { withFileTypes: true })
      for (const e of entries) {
        if (e.isDirectory()) out.add(e.name)
      }
    } catch {
      // ignore missing dirs
    }
  }
  return [...out].sort()
}

async function main(): Promise<void> {
  const { days, out, planCostUsd, planName } = parseArgs(process.argv.slice(2))
  const cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000
  const projectsDir = join(homedir(), '.claude', 'projects')

  let projectDirs: string[]
  try {
    projectDirs = await readdir(projectsDir)
  } catch (e) {
    console.error(`Cannot read ${projectsDir}: ${(e as Error).message}`)
    process.exit(1)
  }

  const toolCounts = new Map<string, number>()
  const skillCountsImplicit = new Map<string, number>()
  const slashCommandCountsExplicit = new Map<string, number>()
  const modelUsage = new Map<string, ModelUsageAcc>()
  const projectStats = new Map<
    string,
    {
      sessions: Set<string>
      userMessages: number
      toolUses: number
      cwd: string
    }
  >()
  const firstUserMessages: Array<{
    project: string
    sessionId: string
    content: string
    timestamp: string
  }> = []
  const stumbles: Array<{
    project: string
    content: string
    timestamp: string
    precedingTools: string[]
  }> = []

  let totalUserMessages = 0
  const allSessions = new Set<string>()
  let scannedFiles = 0

  for (const projectSlug of projectDirs) {
    const fullDir = join(projectsDir, projectSlug)
    let entries: string[]
    try {
      const st = await stat(fullDir)
      if (!st.isDirectory()) continue
      entries = await readdir(fullDir)
    } catch {
      continue
    }

    if (!projectStats.has(projectSlug)) {
      projectStats.set(projectSlug, {
        sessions: new Set(),
        userMessages: 0,
        toolUses: 0,
        cwd: decodeProjectSlug(projectSlug),
      })
    }
    const stats = projectStats.get(projectSlug)!

    for (const file of entries) {
      if (!file.endsWith('.jsonl')) continue
      const path = join(fullDir, file)
      const fileStat = await stat(path).catch(() => null)
      if (!fileStat) continue
      // Skip files whose latest write predates the window. JSONL lines
      // also carry their own timestamp, which we double-check per line.
      if (fileStat.mtimeMs < cutoffMs) continue
      scannedFiles++

      const rl = createInterface({
        input: createReadStream(path),
        crlfDelay: Number.POSITIVE_INFINITY,
      })

      const recentTools: string[] = []
      let sessionFirstUserSeen = false
      let sessionId: string | undefined

      for await (const line of rl) {
        if (!line.trim()) continue
        let evt: AnyEvent
        try {
          evt = JSON.parse(line) as AnyEvent
        } catch {
          continue
        }

        const ts = (evt as { timestamp?: string }).timestamp
          ? Date.parse((evt as { timestamp: string }).timestamp)
          : 0
        if (ts && ts < cutoffMs) continue

        if (!sessionId) {
          const sid = (evt as { sessionId?: string }).sessionId
          if (sid) sessionId = sid
        }

        if (evt.type === 'assistant') {
          const asst = evt as AssistantEvent
          const model = asst.message?.model
          const usage = asst.message?.usage
          if (model && usage) {
            let mu = modelUsage.get(model)
            if (!mu) {
              mu = {
                model,
                inputTokens: 0,
                outputTokens: 0,
                cacheReadTokens: 0,
                cacheCreation5mTokens: 0,
                cacheCreation1hTokens: 0,
                estimatedUsd: 0,
                requests: 0,
              }
              modelUsage.set(model, mu)
            }
            mu.inputTokens += usage.input_tokens ?? 0
            mu.outputTokens += usage.output_tokens ?? 0
            mu.cacheReadTokens += usage.cache_read_input_tokens ?? 0
            mu.cacheCreation5mTokens +=
              usage.cache_creation?.ephemeral_5m_input_tokens ?? 0
            mu.cacheCreation1hTokens +=
              usage.cache_creation?.ephemeral_1h_input_tokens ?? 0
            mu.requests++
          }
          const content = asst.message?.content
          if (!Array.isArray(content)) continue
          for (const item of content) {
            if (item.type !== 'tool_use') continue
            const tu = item as ToolUse
            const name = tu.name
            toolCounts.set(name, (toolCounts.get(name) ?? 0) + 1)
            stats.toolUses++
            recentTools.push(name)
            if (recentTools.length > 5) recentTools.shift()
            if (name === 'Skill') {
              const skillName =
                tu.input && typeof tu.input.skill === 'string'
                  ? (tu.input.skill as string)
                  : undefined
              if (skillName) {
                skillCountsImplicit.set(
                  skillName,
                  (skillCountsImplicit.get(skillName) ?? 0) + 1,
                )
              }
            }
          }
        } else if (evt.type === 'user') {
          const u = evt as UserEvent
          const c = u.message?.content
          if (typeof c !== 'string') continue
          totalUserMessages++
          stats.userMessages++

          const slash = extractSlashCommand(c)
          if (slash) {
            slashCommandCountsExplicit.set(
              slash,
              (slashCommandCountsExplicit.get(slash) ?? 0) + 1,
            )
          }

          if (!sessionFirstUserSeen && sessionId) {
            sessionFirstUserSeen = true
            firstUserMessages.push({
              project: projectSlug,
              sessionId,
              content: c.slice(0, 400),
              timestamp: u.timestamp ?? '',
            })
          }

          // Stumble: short message + matches a correction pattern.
          if (c.length <= 80 && STUMBLE_PATTERNS.some((re) => re.test(c))) {
            stumbles.push({
              project: projectSlug,
              content: c.slice(0, 120),
              timestamp: u.timestamp ?? '',
              precedingTools: [...recentTools],
            })
          }
        }
      }

      if (sessionId) {
        stats.sessions.add(sessionId)
        allSessions.add(sessionId)
      }
    }
  }

  const cwd = process.cwd()
  const availableSkills = await listAvailableSkills(cwd)
  const identity = detectIdentity(cwd)

  // Compute USD per model
  for (const mu of modelUsage.values()) {
    const key = detectPricingKey(mu.model)
    if (!key) continue
    const p = PRICING[key]
    mu.estimatedUsd =
      (mu.inputTokens * p.input +
        mu.outputTokens * p.output +
        mu.cacheReadTokens * p.cacheRead +
        mu.cacheCreation5mTokens * p.cacheWrite5m +
        mu.cacheCreation1hTokens * p.cacheWrite1h) /
      1_000_000
  }
  const totalEstimatedUsd = [...modelUsage.values()].reduce(
    (acc, mu) => acc + mu.estimatedUsd,
    0,
  )
  const totalInputTokens = [...modelUsage.values()].reduce(
    (acc, mu) => acc + mu.inputTokens,
    0,
  )
  const totalOutputTokens = [...modelUsage.values()].reduce(
    (acc, mu) => acc + mu.outputTokens,
    0,
  )
  const totalCacheReadTokens = [...modelUsage.values()].reduce(
    (acc, mu) => acc + mu.cacheReadTokens,
    0,
  )
  const totalCacheCreationTokens = [...modelUsage.values()].reduce(
    (acc, mu) => acc + mu.cacheCreation1hTokens + mu.cacheCreation5mTokens,
    0,
  )
  const totalRequests = [...modelUsage.values()].reduce(
    (acc, mu) => acc + mu.requests,
    0,
  )
  // Plan cost prorated to the analysis window.
  const planCostUsdForWindow = (planCostUsd * days) / 30
  const paybackRatio =
    planCostUsdForWindow === 0 ? 0 : totalEstimatedUsd / planCostUsdForWindow

  const totalToolUses = [...toolCounts.values()].reduce((a, b) => a + b, 0)
  const totalImplicitSkillCalls = [...skillCountsImplicit.values()].reduce(
    (a, b) => a + b,
    0,
  )
  const totalExplicitSlashCommands = [
    ...slashCommandCountsExplicit.values(),
  ].reduce((a, b) => a + b, 0)

  const scoreCards = buildScoreCards({
    sessions: allSessions.size,
    userMessages: totalUserMessages,
    toolUses: totalToolUses,
    implicitSkills: totalImplicitSkillCalls,
    explicitSlash: totalExplicitSlashCommands,
    stumbles: stumbles.length,
    bash: toolCounts.get('Bash') ?? 0,
    edit: toolCounts.get('Edit') ?? 0,
    write: toolCounts.get('Write') ?? 0,
    agent: toolCounts.get('Agent') ?? 0,
    taskCreate: toolCounts.get('TaskCreate') ?? 0,
    taskUpdate: toolCounts.get('TaskUpdate') ?? 0,
    estimatedUsd: totalEstimatedUsd,
    planCostUsdForWindow,
  })
  const overall = overallGrade(scoreCards)

  const result = {
    generatedAt: new Date().toISOString(),
    identity,
    days,
    cwd,
    scannedFiles,
    summary: {
      totalSessions: allSessions.size,
      totalUserMessages,
      totalProjects: projectStats.size,
      totalToolUses,
      totalImplicitSkillCalls,
      totalExplicitSlashCommands,
      totalStumbles: stumbles.length,
      totalRequests,
      totalInputTokens,
      totalOutputTokens,
      totalCacheReadTokens,
      totalCacheCreationTokens,
      totalEstimatedUsd,
      paybackRatio,
      planName,
      planCostUsdPerMonth: planCostUsd,
      planCostUsdForWindow,
    },
    modelUsage: Object.fromEntries(
      [...modelUsage].sort((a, b) => b[1].estimatedUsd - a[1].estimatedUsd),
    ),
    scores: {
      overall,
      cards: scoreCards,
    },
    toolCounts: Object.fromEntries(
      [...toolCounts].sort((a, b) => b[1] - a[1]),
    ),
    skillCountsImplicit: Object.fromEntries(
      [...skillCountsImplicit].sort((a, b) => b[1] - a[1]),
    ),
    slashCommandCountsExplicit: Object.fromEntries(
      [...slashCommandCountsExplicit].sort((a, b) => b[1] - a[1]),
    ),
    projects: Object.fromEntries(
      [...projectStats]
        .map(
          ([k, v]) =>
            [
              k,
              {
                cwd: v.cwd,
                sessions: v.sessions.size,
                userMessages: v.userMessages,
                toolUses: v.toolUses,
              },
            ] as const,
        )
        .sort((a, b) => b[1].toolUses - a[1].toolUses),
    ),
    availableSkills,
    firstUserMessagesSample: firstUserMessages.slice(0, 120),
    stumblesSample: stumbles.slice(0, 60),
  }

  await writeFile(out, JSON.stringify(result, null, 2))
  console.log(`Wrote ${out}`)
  console.log(
    `Identity: ${identity.gitUserName ?? identity.systemUser} <${identity.gitUserEmail ?? '?'}> @ ${identity.hostname}`,
  )
  console.log(
    `Scanned: ${scannedFiles} files, ${result.summary.totalSessions} sessions, ${result.summary.totalUserMessages} user messages`,
  )
  const topTools = Object.entries(result.toolCounts).slice(0, 5)
  console.log('Top tools:', topTools)
  const topSkills = Object.entries(result.skillCountsImplicit).slice(0, 5)
  console.log('Top implicit skills:', topSkills)
  const topSlash = Object.entries(result.slashCommandCountsExplicit).slice(0, 5)
  console.log('Top explicit slash commands:', topSlash)
  console.log(
    `\nOverall: ${overall.grade} (avg ${overall.averageNumeric.toFixed(2)} / 5.00)`,
  )
  for (const c of scoreCards) {
    const val =
      c.unit === '%'
        ? `${c.value.toFixed(2)}%`
        : `${c.value.toFixed(2)} ${c.unit}`
    console.log(`  ${c.grade}  ${c.label.padEnd(20, '　')} ${val}`)
  }
  console.log(
    `\nCost (API equivalent): $${totalEstimatedUsd.toFixed(2)} / ` +
      `Plan ${planName} for ${days}d = $${planCostUsdForWindow.toFixed(2)} → ` +
      `Payback ${paybackRatio.toFixed(2)}x`,
  )
  for (const [model, mu] of [...modelUsage].sort(
    (a, b) => b[1].estimatedUsd - a[1].estimatedUsd,
  )) {
    console.log(
      `  ${model.padEnd(28)} $${mu.estimatedUsd.toFixed(2).padStart(8)} ` +
        `(${mu.requests} req, in:${mu.inputTokens} out:${mu.outputTokens} ` +
        `cache_r:${mu.cacheReadTokens} cache_w_1h:${mu.cacheCreation1hTokens})`,
    )
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
