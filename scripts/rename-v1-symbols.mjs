import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { decision, names } from './v1-symbol-decisions.mjs'
const require = createRequire(import.meta.url)
const ts = require('../backend/node_modules/typescript')
const system = process.argv[2]
const filter = process.argv[3] ?? ''
if (!['frontend', 'backend'].includes(system)) throw Error('Choose frontend/backend')
const root = process.cwd()
const slash = f => path.relative(root, f).replaceAll('\\', '/')
function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() && !['generated', 'node_modules', 'dist'].includes(e.name) ? walk(path.join(d, e.name)) : e.isFile() && /\.tsx?$/.test(e.name) ? [path.resolve(d, e.name)] : [])
}
const files = [...walk(system + '/src'), ...walk(system + (system === 'backend' ? '/test' : '/tests')), ...(system === 'frontend' ? walk('frontend/e2e') : [])]
const configName = system + (system === 'frontend' ? '/tsconfig.app.json' : '/tsconfig.json')
const cfg = ts.readConfigFile(configName, ts.sys.readFile)
const parsed = ts.parseJsonConfigFileContent(cfg.config, ts.sys, path.resolve(system))
const snapshots = new Map(files.map(f => [f, fs.readFileSync(f, 'utf8')]))
const host = {
  getScriptFileNames: () => files, getScriptVersion: () => '1',
  getScriptSnapshot: f => fs.existsSync(f) ? ts.ScriptSnapshot.fromString(snapshots.get(f) ?? fs.readFileSync(f, 'utf8')) : undefined,
  getCurrentDirectory: () => root, getCompilationSettings: () => parsed.options,
  getDefaultLibFileName: ts.getDefaultLibFilePath, fileExists: ts.sys.fileExists, readFile: ts.sys.readFile,
  readDirectory: ts.sys.readDirectory, directoryExists: ts.sys.directoryExists,
}
const ls = ts.createLanguageService(host)
const inventory = fs.readFileSync('docs/architecture/' + (process.env.V1_EXTRA === '1' ? 'v1-extra-candidates.tsv' : 'v1-business-name-candidates.tsv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split('\t'))
const reviewed = [], edits = new Map(), seenPositions = new Set()
const aliasMode = process.env.V1_ALIAS === '1'
const logFile = 'docs/architecture/v1-closure-symbol-review-' + system + (filter ? '-' + filter.replaceAll('/', '_').replaceAll('\\', '_') : '') + (process.env.V1_EXTRA === '1' ? '-extra' : '') + (aliasMode ? '-alias' : '') + '.json'
for (const file of files.filter(f => slash(f).startsWith(system + '/src/') && (!filter || slash(f).includes(filter)))) {
  const source = ls.getProgram().getSourceFile(file)
  if (!source) continue
  const candidates = aliasMode ? [] : inventory.filter(r => r[0] === slash(file))
  if (aliasMode) {
    function aliases(n) {
      if ((ts.isImportSpecifier(n) || ts.isExportSpecifier(n)) && n.propertyName && names.has(n.name.text)) candidates.push([slash(file), '0', ts.SyntaxKind[n.kind], n.name.text])
      ts.forEachChild(n, aliases)
    }
    aliases(source)
  }
  if (!candidates.length) continue
  const expected = new Map()
  for (const r of candidates) { const key = r[2] + ':' + r[3]; expected.set(key, (expected.get(key) ?? 0) + 1) }
  const declarations = []
  function add(name, kind) {
    if (ts.isIdentifier(name)) {
      const key = kind + ':' + name.text
      if (expected.has(key)) declarations.push({ name, kind, key })
    } else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)) {
      for (const e of name.elements) if (ts.isBindingElement(e)) add(e.name, kind)
    }
  }
  function visit(n) {
    if (aliasMode && (ts.isImportSpecifier(n) || ts.isExportSpecifier(n)) && n.propertyName) add(n.name, ts.SyntaxKind[n.kind])
    else if ((ts.isClassDeclaration(n) || ts.isFunctionDeclaration(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) || ts.isMethodDeclaration(n) || ts.isPropertyDeclaration(n) || ts.isPropertySignature(n) || process.env.V1_EXTRA === '1' && ts.isPropertyAssignment(n)) && n.name) add(n.name, ts.SyntaxKind[n.kind])
    else if (ts.isVariableDeclaration(n) || ts.isParameter(n)) add(n.name, ts.SyntaxKind[n.kind])
    ts.forEachChild(n, visit)
  }
  visit(source)
  for (const { name, kind, key } of declarations) {
    const pos = name.getStart(source), id = file + ':' + pos
    if (seenPositions.has(id)) continue
    seenPositions.add(id)
    const d = decision(name.text, slash(file), kind)
    const references = ls.findRenameLocations(file, pos, false, false, !ts.isExportSpecifier(name.parent)) ?? []
    const item = { file: slash(file), line: source.getLineAndCharacterOfPosition(pos).line + 1, kind, before: name.text, ...d, consumers: [...new Set(references.map(r => slash(r.fileName)))], references: references.length }
    reviewed.push(item)
    if (d.target === name.text) continue
    const info = ls.getRenameInfo(file, pos, { allowRenameOfImportPath: false })
    if (!info.canRename || !references.length) throw Error('Cannot rename ' + id + ': ' + name.text)
    for (const r of references) {
      r.fileName = path.resolve(r.fileName)
      if (!snapshots.has(r.fileName)) throw Error('Rename escaped source/test workspace: ' + r.fileName)
      const key = r.fileName + ':' + r.textSpan.start + ':' + r.textSpan.length
      const replacement = (r.prefixText ?? '') + d.target + (r.suffixText ?? '')
      const previous = edits.get(key)
      if (previous && previous.target !== d.target) throw Error('Conflicting semantic decisions: ' + key + ' ' + previous.target + '/' + d.target)
      if (previous && previous.replacement !== replacement) {
        // Property and local binding both selected: drop alias preservation when both names change together.
        previous.replacement = d.target
      } else if (!previous) edits.set(key, { file: r.fileName, start: r.textSpan.start, length: r.textSpan.length, target: d.target, replacement })
    }
  }
  process.stdout.write(slash(file) + ': ' + declarations.length + ' declarations reviewed\n')
}
fs.writeFileSync(logFile, JSON.stringify(reviewed, null, 2) + '\n')
// An explicit dry run is useful before mutations; no fallback to textual replace exists.
if (process.env.V1_RENAME_APPLY !== '1') { console.log('Dry run: ' + reviewed.length + ' decisions; ' + edits.size + ' reference edits'); process.exit(0) }
for (const file of new Set([...edits.values()].map(e => e.file))) {
  let source = snapshots.get(file)
  if (fs.readFileSync(file, 'utf8') !== source) throw Error('Concurrent file change: ' + file)
  const fileEdits = [...edits.values()].filter(e => e.file === file).sort((a, b) => b.start - a.start)
  let previousStart = source.length + 1
  for (const e of fileEdits) {
    if (e.start + e.length > previousStart) throw Error('Overlapping edit: ' + file)
    source = source.slice(0, e.start) + e.replacement + source.slice(e.start + e.length)
    previousStart = e.start
  }
  fs.writeFileSync(file, source)
}
console.log('Applied ' + reviewed.length + ' decisions; ' + edits.size + ' semantic references')
ls.dispose()
