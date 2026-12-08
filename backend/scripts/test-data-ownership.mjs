import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const checker = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'check-data-ownership.mjs')
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ptit-data-ownership-'))
function write(root, relative, content) {
  const file = path.join(root, relative)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}
function run(root) {
  return spawnSync(process.execPath, [checker], { encoding: 'utf8', env: { ...process.env, DATA_OWNERSHIP_CHECK_ROOT: root } })
}

try {
  const valid = path.join(temporaryRoot, 'valid')
  write(valid, 'tai-khoan/tai-khoan.service.ts', 'export class TaiKhoanService { tao() { return this.prisma.taiKhoanNguoiDung.create({}) } }')
  write(valid, 'ho-so-dang-vien/ho-so.service.ts', 'export class HoSoService { ghiAudit() { return this.prisma.nhatKyKiemToan.create({}) } }')
  const passing = run(valid)
  assert.equal(passing.status, 0, passing.stderr || passing.stdout)

  const invalid = path.join(temporaryRoot, 'invalid')
  write(invalid, 'nam-hoc/nam-hoc.service.ts', 'export class NamHocService { sai() { return this.prisma.taiKhoanNguoiDung.delete({}) } }')
  const failing = run(invalid)
  assert.notEqual(failing.status, 0, 'non-owner Prisma write unexpectedly passed')
  assert.ok((failing.stdout + failing.stderr).includes("belongs to 'tai-khoan'"))
  console.log('Data ownership fitness fixtures passed (owner and append-only writes accepted; cross-owner write rejected).')
} finally {
  fs.rmSync(temporaryRoot, { recursive: true, force: true })
}
