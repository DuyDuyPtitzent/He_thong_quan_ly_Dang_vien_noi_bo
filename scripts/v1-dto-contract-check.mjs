// Static contract check; complements source review and authenticated HTTP tests.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('../backend/node_modules/typescript')
const git = (...args) => execFileSync('git',args,{encoding:'utf8',maxBuffer:20e6}).trim()
const aliases = new Map([['editableProfileFields','cacTruongHoSoDuocSua'],['sanitizeRejectionHtml','lamSachHtmlLyDoTuChoi']])
function canonical(node, sf) {
  const result = ts.transform(node,[context => root => {
    const visit = n => ts.isIdentifier(n) && aliases.has(n.text) ? ts.factory.createIdentifier(aliases.get(n.text)) : ts.visitEachChild(n,visit,context)
    return ts.visitNode(root,visit)
  }])
  try { return ts.createPrinter({removeComments:true}).printNode(ts.EmitHint.Unspecified,result.transformed[0],sf) }
  finally { result.dispose() }
}
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?e.name==='generated'?[]:walk(d+'/'+e.name):[d+'/'+e.name])}
const beforeFiles=git('ls-tree','-r','--name-only','f2ecc65','backend/src').split('\n').filter(f=>f.endsWith('.dto.ts'))
const afterFiles=walk('backend/src').filter(f=>f.endsWith('.dto.ts'))
const parse=(file,text)=>ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true)
function shapes(files,read){
  const out=[]
  for(const file of files){const sf=parse(file,read(file));for(const cls of sf.statements.filter(ts.isClassDeclaration)){
    const props=cls.members.filter(ts.isPropertyDeclaration).map(p=>({name:p.name.getText(sf),optional:!!p.questionToken,decorators:(ts.getDecorators(p)??[]).map(d=>canonical(d,sf)).sort(),initializer:p.initializer?canonical(p.initializer,sf):null})).sort((a,b)=>a.name.localeCompare(b.name))
    out.push(JSON.stringify(props))
  }}
  return out.sort()
}
const before=shapes(beforeFiles,f=>git('show','f2ecc65:'+f)),after=shapes(afterFiles,f=>fs.readFileSync(f,'utf8'))
const oldDto=parse('old.ts',git('show','f2ecc65:backend/src/modules/member-profiles/member-profile-updates.dto.ts'))
const newDto=parse('new.ts',fs.readFileSync('backend/src/modules/ho-so-dang-vien/cap-nhat-ho-so.dto.ts','utf8'))
const initializer=(sf,name)=>sf.statements.filter(ts.isVariableStatement).flatMap(n=>[...n.declarationList.declarations]).find(n=>n.name.getText(sf)===name).initializer
const oldSan=parse('old.ts',git('show','f2ecc65:backend/src/modules/member-profiles/rich-text-sanitizer.ts'))
const newSan=parse('new.ts',fs.readFileSync('backend/src/modules/ho-so-dang-vien/lam-sach-van-ban-giau-dinh-dang.ts','utf8'))
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const result={baseline:'f2ecc65',baselineDtoFiles:beforeFiles.length,currentDtoFiles:afterFiles.length,classes:before.length,fieldNamesOptionalityValidationDecoratorsDefaultsEqual:equal(before,after),verifiedInternalAliases:[...aliases],allowlistInitializerEqual:canonical(initializer(oldDto,'editableProfileFields'),oldDto)===canonical(initializer(newDto,'cacTruongHoSoDuocSua'),newDto),sanitizerModuleEqualAfterIdentifierNormalization:canonical(oldSan,oldSan)===canonical(newSan,newSan),limits:'Static DTO property/decorator/default comparison, normalizing only the two explicit internal aliases after checking their definitions. Does not compare all response schemas or HTTP exception snapshots.'}
fs.writeFileSync('docs/architecture/v1-dto-contract-check.json',JSON.stringify(result,null,2)+'\n')
console.log(result)
if(!result.fieldNamesOptionalityValidationDecoratorsDefaultsEqual||!result.allowlistInitializerEqual||!result.sanitizerModuleEqualAfterIdentifierNormalization)process.exitCode=1
