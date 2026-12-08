import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const sourceRoot = path.resolve(process.env.ARCHITECTURE_CHECK_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src'))
const moduleRoot = path.join(sourceRoot, 'modules')
const violations = []
const files = []

function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) collect(absolute)
    else if (entry.name.endsWith('.ts')) files.push(absolute)
  }
}

collect(sourceRoot)

for (const file of files) {
  const relative = path.relative(sourceRoot, file).split(path.sep).join('/')
  const content = fs.readFileSync(file, 'utf8')

  if (relative.endsWith('.controller.ts') && /\bthis\.prisma\b|\bPrismaService\b/.test(content)) {
    violations.push(`${relative}: HTTP controllers must delegate persistence to an application service`)
  }
  if (/\bforwardRef\s*\(/.test(content)) {
    violations.push(`${relative}: forwardRef requires an explicitly documented exception and architecture review`)
  }

  if (relative.startsWith('infrastructure/')) {
    const imports = content.matchAll(/(?:\bfrom\s*|\bimport\s*\()(['"])([^'"]+)\1/g)
    for (const match of imports) {
      const specifier = match[2]
      if (specifier.includes('/modules/') || specifier.startsWith('../modules/')) {
        violations.push(`${relative}: infrastructure cannot depend on business modules (${specifier})`)
      }
    }
  }

  const moduleMatch = relative.match(/^modules\/([^/]+)\//)
  if (moduleMatch) {
    const owner = moduleMatch[1]
    const imports = content.matchAll(/(?:\bfrom\s*|\bimport\s*\()(['"])([^'"]+)\1/g)
    for (const match of imports) {
      const specifier = match[2]
      if (!specifier.startsWith('.')) continue
      const resolved = path.resolve(path.dirname(file), specifier)
      const targetRelative = path.relative(moduleRoot, resolved).split(path.sep).join('/')
      if (targetRelative === '..' || targetRelative.startsWith('../')) continue
      const targetMatch = targetRelative.match(/^([^/]+)(?:\/|$)/)
      const target = targetMatch?.[1]
      if (target && target !== owner && path.basename(specifier) !== target) {
        violations.push(`${relative}: cross-module import '${specifier}' must use the public entry for '${target}'`)
      }
    }
  }
}

const moduleFiles = files.filter((file) => /^modules\/[^/]+\/[^/]+\.module\.ts$/.test(path.relative(sourceRoot, file).split(path.sep).join('/')))
const moduleEdges = new Map()
for (const file of moduleFiles) {
  const content = fs.readFileSync(file, 'utf8')
  const relative = path.relative(sourceRoot, file).split(path.sep).join('/')
  const owner = relative.match(/^modules\/([^/]+)\/[^/]+\.module\.ts$/)?.[1]
  if (!owner) continue
  const importedAliases = new Map()
  for (const match of content.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    const target = path.basename(match[2].replace(/\/$/, ''))
    for (const imported of match[1].split(',')) {
      const name = imported.trim().split(/\s+as\s+/).at(-1)
      if (name?.endsWith('Module')) importedAliases.set(name, target)
    }
  }
  const importsArray = content.match(/imports\s*:\s*\[([\s\S]*?)\]/)?.[1] ?? ''
  const dependencies = [...importsArray.matchAll(/\b([A-Z]\w*Module)\b/g)]
    .map((match) => importedAliases.get(match[1]))
    .filter((target) => target && moduleFiles.some((candidate) => path.relative(sourceRoot, candidate).split(path.sep).join('/').startsWith(`modules/${target}/`)))
  moduleEdges.set(owner, [...new Set(dependencies)])
}

const visitingModules = new Set()
const visitedModules = new Set()
const moduleStack = []
function visitModule(moduleName) {
  if (visitingModules.has(moduleName)) {
    const start = moduleStack.indexOf(moduleName)
    violations.push(`Nest module cycle: ${[...moduleStack.slice(start), moduleName].join(' -> ')}`)
    return
  }
  if (visitedModules.has(moduleName)) return
  visitingModules.add(moduleName)
  moduleStack.push(moduleName)
  for (const dependency of moduleEdges.get(moduleName) ?? []) visitModule(dependency)
  moduleStack.pop()
  visitingModules.delete(moduleName)
  visitedModules.add(moduleName)
}
for (const moduleName of moduleEdges.keys()) visitModule(moduleName)

if (violations.length) {
  console.error(`Backend module boundary check failed (${violations.length}):`)
  for (const violation of new Set(violations)) console.error(`- ${violation}`)
  process.exitCode = 1
} else {
  console.log(`Backend module boundary check passed (${files.length} source files scanned).`)
}
