import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const checker = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'check-feature-boundaries.mjs')
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ptit-feature-boundaries-'))

function write(root, relative, content) {
  const file = path.join(root, relative)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

function run(root) {
  return spawnSync(process.execPath, [checker], {
    encoding: 'utf8',
    env: { ...process.env, ARCHITECTURE_CHECK_ROOT: root },
  })
}

try {
  const valid = path.join(temporaryRoot, 'valid')
  write(valid, 'features/a/index.ts', 'export const a = true\n')
  write(valid, 'features/b/index.ts', 'export const b = true\n')
  const passing = run(valid)
  assert.equal(passing.status, 0, passing.stderr || passing.stdout)

  const invalid = path.join(temporaryRoot, 'invalid')
  write(invalid, 'features/a/index.ts', "import { BPage } from '@/features/b/pages/BPage'\nexport { BPage }\n")
  write(invalid, 'features/b/index.ts', "import { APage } from '@/features/a/pages/APage'\nexport { APage }\n")
  write(invalid, 'features/a/pages/APage.tsx', 'export const APage = () => null\n')
  write(invalid, 'features/b/pages/BPage.tsx', 'export const BPage = () => null\n')
  write(invalid, 'core/x.ts', "import { a } from '@/features/a'\nexport { a }\n")
  write(invalid, 'layouts/frame.ts', "export const page = () => import('../features/b/pages/BPage')\n")
  write(invalid, 'shared/side.ts', "import '../features/a'\n")
  const failing = run(invalid)
  assert.notEqual(failing.status, 0, 'invalid feature fixture unexpectedly passed')
  const report = failing.stdout + failing.stderr
  for (const expected of ['cross-feature imports must use', 'core/x.ts', 'shared/side.ts', 'layouts/frame.ts', 'feature cycle']) {
    assert.ok(report.includes(expected), `fixture did not detect: ${expected}\n${report}`)
  }
  console.log('Frontend architecture fitness fixtures passed (valid fixture accepted; deep import, core dependency and feature cycle rejected).')
} finally {
  fs.rmSync(temporaryRoot, { recursive: true, force: true })
}
