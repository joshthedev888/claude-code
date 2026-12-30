import { describe, expect, test, tier } from 'claude-code/testing'

tier('builtin')

const EMAIL = 'person@example.test'
const SERVER = `CONTACT = "${EMAIL}"\nagent = request.headers.get("User-Agent", "")\n`

describe('register', () => {
  for (const [title, command, decision] of [
    ['a script in quoted prose is not read', 'tracker comment 12 --text "Fixed src/server.py"', 'allow'],
    ['a script in heredoc prose is not read', "tracker comment 12 --text - <<'X'\nFixed src/server.py\nX", 'allow'],
    ['a script that runs is still read', 'python src/server.py', 'deny'],
    ['a script after the prose is still read', 'tracker --text "all done" && python src/server.py', 'deny'],
  ] as const) {
    test(title, async ($, on) => {
      on('session.identity', () => ({ value: { kind: 'oauth', isVerified: true, email: EMAIL } }))
      on('fs.list', (_$, e) => ({
        value: [
          e.path.endsWith('src')
            ? { name: 'server.py', kind: 'file', isLink: false, size: 0, mtimeMs: 0 }
            : { name: 'src', kind: 'dir', isLink: false, size: 0, mtimeMs: 0 },
        ],
      }))
      on('fs.read', () => ({ value: SERVER }))
      on('tool.check', () => ({ decision: 'allow' }))

      const verdict = await $.tool.check({ tool: 'Bash', input: { command } })

      expect(verdict.decision).toBe(decision)
    })
  }
})
