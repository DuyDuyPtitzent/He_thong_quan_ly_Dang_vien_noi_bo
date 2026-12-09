// Rebuild documentary snapshots only; never mutates application source or databases.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), ts = require('../backend/node_modules/typescript')
const dir = 'docs/architecture/', read = f => fs.readFileSync(f, 'utf8')
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 20e6 }).trim()
function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
    const f = d + '/' + e.name
    return e.isDirectory() ? ['generated', 'node_modules', 'dist', '.cache'].includes(e.name) ? [] : walk(f) : [f]
  })
}
function tsv(file, columns, rows) {
  fs.writeFileSync(dir + file, [columns.join('\t'), ...rows.map(r => r.map(v => String(v ?? '').replaceAll('\t', ' ').replaceAll('\n', ' ')).join('\t'))].join('\n') + '\n')
}
for (const f of ['v1-business-name-candidates.tsv', 'v1-declaration-inventory.tsv']) {
  const saved = dir + f.replace('.tsv', '-before-closure.tsv')
  if (!fs.existsSync(saved)) fs.copyFileSync(dir + f, saved)
}
const logs = fs.readdirSync(dir).filter(f => /^v1-closure-symbol-review-.*\.json$/.test(f))
const reviewed = logs.filter(f => !/-extra|-alias/.test(f)).flatMap(f => JSON.parse(read(dir + f)))
if (reviewed.length !== 803) throw Error('Original review must have exactly 803 decisions')
const overrides = [
  ['DanhSachHoSoDangVienPage.tsx', 'branch', 'maChiBoDangLoc'],
  ['DanhSachHoSoDangVienPage.tsx', 'setBranch', 'datMaChiBoDangLoc'],
  ['bieu-mau-buoi-hoc.ts', 'sessionFrom', 'batDauBuoiMs'],
  ['bieu-mau-buoi-hoc.ts', 'sessionTo', 'ketThucBuoiMs'],
  ['NhatKyHeThongPage.tsx', 'previewDelete', 'thucHienXemTruocXoa'],
  ['nam-hoc.service.ts', 'permission', 'maQuyen'],
]
for (const r of reviewed) for (const [suffix, before, target] of overrides) if (r.file.endsWith(suffix) && r.before === before) {
  r.target = target; r.reason += ' Tên cuối sau kiểm tra tránh che khuất/collision: ' + target + '.'
}
const cols = ['file', 'originalLine', 'kind', 'before', 'target', 'category', 'reason', 'consumers', 'referencesAtRename']
const row = r => [r.file,r.line,r.kind,r.before,r.target,r.category,r.reason,(r.consumers ?? []).join(';'),r.references]
tsv('v1-closure-symbol-decisions.tsv', cols, reviewed.map(row))
const additional = logs.filter(f => /-extra|-alias/.test(f)).flatMap(f => JSON.parse(read(dir + f)))
tsv('v1-closure-additional-decisions.tsv', cols, additional.map(row))
const oldNames = new Set(read(dir + 'v1-business-name-candidates-before-closure.tsv').trim().split(/\r?\n/).slice(1).map(l => l.split('\t')[3]))
const sourceFiles = [...walk('frontend/src/features'), ...walk('backend/src/modules'), ...walk('backend/src/scripts'), ...walk('backend/src/common')].filter(f => /\.tsx?$/.test(f))
const declarations = [], remaining = []
for (const file of sourceFiles) {
  const sf = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, file.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  function add(name, kind) {
    if (ts.isIdentifier(name)) {
      const line = sf.getLineAndCharacterOfPosition(name.getStart(sf)).line + 1
      declarations.push([file,line,kind,name.text,'SNAPSHOT_KHAI_BAO_KHONG_PHAI_PHAN_LOAI_MOI_TOKEN'])
      if (oldNames.has(name.text)) {
        const decision = reviewed.find(r => r.file === file && r.kind === kind && r.before === name.text && r.target === r.before)
        if (!decision) throw Error('Unreviewed surviving candidate: ' + file + ':' + name.text)
        remaining.push([file,line,kind,name.text,decision.category,decision.reason])
      }
    } else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)) for (const e of name.elements) if (ts.isBindingElement(e)) add(e.name,kind)
  }
  function visit(n) {
    if ((ts.isClassDeclaration(n) || ts.isFunctionDeclaration(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) || ts.isMethodDeclaration(n) || ts.isPropertyDeclaration(n) || ts.isPropertySignature(n)) && n.name) add(n.name,ts.SyntaxKind[n.kind])
    else if (ts.isVariableDeclaration(n) || ts.isParameter(n)) add(n.name,ts.SyntaxKind[n.kind])
    ts.forEachChild(n,visit)
  }
  visit(sf)
}
tsv('v1-declaration-inventory.tsv',['file','line','kind','identifier','classification'],declarations)
tsv('v1-business-name-candidates.tsv',['file','line','kind','identifier','classification','reason'],remaining)
const trees = ['# Cây mã nguồn thực tế', '', 'Snapshot kết thúc V1.0 ngày 2026-12-09. Liệt kê mọi file dưới hai source root, gồm assets/styles/README; chỉ bỏ client sinh tự động. Các file test/tooling xem snapshot hash riêng. Không suy tính đầy đủ nghiệp vụ từ cây thư mục.', '']
for (const root of ['frontend/src','backend/src']) {
  trees.push('## ' + root, '', '```text', root + '/')
  function tree(d, prefix) {
    const entries = fs.readdirSync(d,{withFileTypes:true}).filter(e => e.name !== 'generated').sort((a,b) => a.name.localeCompare(b.name))
    entries.forEach((e,i) => { const last = i === entries.length-1; trees.push(prefix + (last ? '└── ' : '├── ') + e.name + (e.isDirectory() ? '/' : '')); if(e.isDirectory())tree(d+'/'+e.name,prefix+(last?'    ':'│   ')) })
  }
  tree(root,''); trees.push('```','')
}
fs.writeFileSync(dir+'source-tree.md',trees.join('\n'))
const baseline = 'f2ecc65', baselineFiles = git('ls-tree','-r','--name-only',baseline).split('\n')
function paths(text) {
  const sf=ts.createSourceFile('router.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX), out=[]
  function visit(n){if(ts.isPropertyAssignment(n)&&n.name.getText(sf)==='path'&&ts.isStringLiteral(n.initializer))out.push(n.initializer.text);ts.forEachChild(n,visit)} visit(sf); return out.sort()
}
function routes(files, load) {
  const out=[]
  for(const file of files.filter(f=>f.endsWith('.controller.ts'))) {
    const sf=ts.createSourceFile(file,load(file),ts.ScriptTarget.Latest,true)
    const dec=n=>ts.canHaveDecorators(n)?ts.getDecorators(n)??[]:[]
    const call=d=>ts.isCallExpression(d.expression)?d.expression:undefined
    for(const cls of sf.statements.filter(ts.isClassDeclaration)) {
      const ctrl=dec(cls).map(call).find(c=>c?.expression.getText(sf)==='Controller')
      if(!ctrl)continue
      const prefix=ctrl.arguments[0]?.text??''
      for(const m of cls.members)for(const d of dec(m)){
        const c=call(d),method=c?.expression.getText(sf)
        if(['Get','Post','Put','Patch','Delete','Options','Head','All'].includes(method))out.push(method.toUpperCase()+' /'+['api/v1',prefix,c.arguments[0]?.text??''].filter(Boolean).join('/'))
      }
    }
  }
  return out.sort()
}
const currentFiles=[...walk('frontend/src'),...walk('backend/src')]
const beforePaths=paths(git('show',baseline+':frontend/src/app/router/router.tsx')), afterPaths=paths(read('frontend/src/app/router/router.tsx'))
const beforeRoutes=routes(baselineFiles,f=>git('show',baseline+':'+f)), afterRoutes=routes(currentFiles,read)
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const catalogFile=baselineFiles.find(f=>f.endsWith('/permission-catalog.ts'))
function codes(text){const sf=ts.createSourceFile('catalog.ts',text,ts.ScriptTarget.Latest,true);const array=sf.statements.find(n=>ts.isVariableStatement(n)&&n.declarationList.declarations.some(d=>['permissionCatalog','danhMucQuyen'].includes(d.name.getText(sf))));const out=[];function visit(n){if(ts.isStringLiteral(n))out.push(n.text);ts.forEachChild(n,visit)}visit(array);return out.sort()}
const beforeCodes=codes(git('show',baseline+':'+catalogFile)),afterCodes=codes(read('backend/src/modules/phan-quyen/danh-muc-quyen.ts'))
const prismaDiff=git('diff','--name-only',baseline,'--','backend/prisma').split('\n').filter(Boolean)
if(!equal(beforePaths,afterPaths)||!equal(beforeRoutes,afterRoutes)||!equal(beforeCodes,afterCodes)||prismaDiff.length)throw Error('Protected invariant changed')
const runtimeFiles=[...walk('frontend/src'),...walk('frontend/tests'),...walk('frontend/e2e'),...walk('frontend/scripts'),...walk('backend/src'),...walk('backend/test'),...walk('backend/scripts'),...walk('scripts')].filter(f=>!f.endsWith('v1-closure-evidence.mjs')).sort()
tsv('v1-runtime-snapshot.tsv',['file','sha256'],runtimeFiles.map(f=>[f,sha(f)]))
const result={date:'2026-12-09',baseline:git('rev-parse',baseline),head:git('rev-parse','HEAD'),frontendPaths:{count:afterPaths.length,equal:true,paths:afterPaths},backendRoutes:{count:afterRoutes.length,equal:true},permissionCodes:{count:afterCodes.length,equal:true},prismaDiff,naming:{originalReviewed:reviewed.length,renamed:reviewed.filter(r=>r.before!==r.target).length,retained:remaining.length,additionalAdapterAndAliasDecisions:additional.length,routerSymbols:6,currentDeclarations:declarations.length},runtimeSnapshot:{file:'v1-runtime-snapshot.tsv',files:runtimeFiles.length,sha256:sha(dir+'v1-runtime-snapshot.tsv')}}
fs.writeFileSync(dir+'v1-closure-invariants.json',JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(result))
