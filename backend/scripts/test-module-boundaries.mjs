import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const checker = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'check-module-boundaries.mjs')
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ptit-module-boundaries-'))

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
  write(valid, 'modules/a/a.module.ts', "import { Module } from '@nestjs/common'\n@Module({})\nexport class AModule {}\n")
  write(valid, 'modules/a/a.service.ts', 'export class AService {}\n')
  const passing = run(valid)
  assert.equal(passing.status, 0, passing.stderr || passing.stdout)

  const invalid = path.join(temporaryRoot, 'invalid')
  write(invalid, 'modules/a/a.module.ts', "import { Module, forwardRef } from '@nestjs/common'\nimport { BModule } from '../b'\n@Module({ imports: [forwardRef(() => BModule)] })\nexport class AModule {}\n")
  write(invalid, 'modules/a/a.controller.ts', "export class AController { constructor(private readonly prisma: PrismaService) {} }\n")
  write(invalid, 'modules/a/a.service.ts', "import { BService } from '../b/b.service'\nexport class AService { constructor(private readonly b: BService) {} }\n")
  write(invalid, 'modules/b/b.module.ts', "import { Module } from '@nestjs/common'\nimport { AModule } from '../a'\n@Module({ imports: [AModule] })\nexport class BModule {}\n")
  const failing = run(invalid)
  assert.notEqual(failing.status, 0, 'invalid module fixture unexpectedly passed')
  const report = failing.stdout + failing.stderr
  for (const expected of ['HTTP controllers must delegate persistence', 'forwardRef requires', 'cross-module import', 'Nest module cycle']) {
    assert.ok(report.includes(expected), `fixture did not detect: ${expected}\n${report}`)
  }
  console.log('Backend architecture fitness fixtures passed (valid fixture accepted; controller, deep import, forwardRef and module cycle rejected).')
} finally {
  fs.rmSync(temporaryRoot, { recursive: true, force: true })
}
