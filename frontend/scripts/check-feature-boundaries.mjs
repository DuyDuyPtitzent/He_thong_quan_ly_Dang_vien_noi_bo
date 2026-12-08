import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = path.resolve(process.env.ARCHITECTURE_CHECK_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src'))
function specifiers(file, source) {
  const found = []
  function visit(node) {
    const target = ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
      ? node.moduleSpecifier
      : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
        ? node.arguments[0] : undefined
    if (target && ts.isStringLiteralLike(target)) found.push(target.text)
    ts.forEachChild(node, visit)
  }
  visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest))
  return found
}
const files = []

function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) collect(absolute)
    else if (/\.(?:ts|tsx)$/.test(entry.name)) files.push(absolute)
  }
}

collect(root)

const violations = []
const featureEdges = new Map()

for (const file of files) {
  const relative = path.relative(root, file).split(path.sep).join('/')
  const ownerMatch = relative.match(/^features\/([^/]+)\//)
  const owner = ownerMatch?.[1]
  const source = fs.readFileSync(file, 'utf8')

  for (const specifier of specifiers(file, source)) {
    const resolved = specifier.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(relative), specifier))
      : specifier.startsWith('@/') ? path.posix.normalize(specifier.slice(2)) : ''
    const targetMatch = resolved.match(/^features\/([^/]+)(?:\/(.*))?$/)
    if (!targetMatch) continue
    const target = targetMatch[1]

    if (/^(?:core|shared|layouts)\//.test(relative)) {
      violations.push(`${relative}: ${specifier} (infrastructure cannot depend on features)`)
      continue
    }

    if (!owner || owner === target) continue
    featureEdges.set(owner, [...(featureEdges.get(owner) ?? []), target])
    if (targetMatch[2]) {
      violations.push(`${relative}: ${specifier} (cross-feature imports must use @/features/${target})`)
    }
  }
}

const visiting = new Set()
const visited = new Set()
const stack = []
function visit(feature) {
  if (visiting.has(feature)) {
    const start = stack.indexOf(feature)
    violations.push(`feature cycle: ${[...stack.slice(start), feature].join(' -> ')}`)
    return
  }
  if (visited.has(feature)) return
  visiting.add(feature)
  stack.push(feature)
  for (const dependency of featureEdges.get(feature) ?? []) visit(dependency)
  stack.pop()
  visiting.delete(feature)
  visited.add(feature)
}
for (const feature of featureEdges.keys()) visit(feature)

if (violations.length) {
  console.error(`Feature boundary check failed (${violations.length}):`)
  for (const violation of new Set(violations)) console.error(`- ${violation}`)
  process.exitCode = 1
} else {
  console.log(`Feature boundary check passed (${files.length} source files scanned).`)
}
