// Rename an explicitly selected anonymous test-double property and its own references.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), ts = require('../backend/node_modules/typescript')
const [file, before, after] = process.argv.slice(2)
if (!file || !before || !after) throw Error('file old new required')
const program = ts.createProgram([path.resolve(file)], { target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, skipLibCheck: true })
const checker = program.getTypeChecker(), sf = program.getSourceFile(path.resolve(file)), symbols = new Set(), receivers = new Set(), edits = []
function collect(n) {
  if ((ts.isPropertyAssignment(n) || ts.isMethodDeclaration(n) || ts.isPropertySignature(n)) && [before, after].includes(n.name.getText(sf))) {
    symbols.add(checker.getSymbolAtLocation(n.name))
    let owner = n.parent
    while (owner && !ts.isVariableDeclaration(owner)) owner = owner.parent
    if (owner) receivers.add(checker.getSymbolAtLocation(owner.name))
  }
  ts.forEachChild(n, collect)
}
collect(sf); symbols.delete(undefined)
if (!symbols.size) throw Error('No selected consumer property in ' + file)
function visit(n) {
  if (ts.isIdentifier(n) && n.text === before && (symbols.has(checker.getSymbolAtLocation(n)) || ts.isPropertyAccessExpression(n.parent) && n.parent.name === n && receivers.has(checker.getSymbolAtLocation(n.parent.expression)))) edits.push([n.getStart(sf), n.getEnd()])
  ts.forEachChild(n, visit)
}
visit(sf)
let s = sf.text
for (const [a,b] of edits.sort((a,b) => b[0]-a[0])) s = s.slice(0,a) + after + s.slice(b)
fs.writeFileSync(file,s)
fs.appendFileSync('docs/architecture/v1-closure-consumer-renames.tsv', [file,before,after,edits.length,'TypeScript checker: selected anonymous double property and matching symbol references'].join('\t')+'\n')
console.log(file + ': ' + edits.length + ' references')
