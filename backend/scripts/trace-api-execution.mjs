import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile)
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, '.')
const program = ts.createProgram(parsed.fileNames, parsed.options)
const checker = program.getTypeChecker()
const typeFlags = ts.TypeFormatFlags.NoTruncation
const root = path.resolve('src')
const location = node => {
  const file = node.getSourceFile()
  return path.relative(root, file.fileName).replaceAll('\\', '/') + ':' + (file.getLineAndCharacterOfPosition(node.getStart()).line + 1)
}
const routes = []
const sourceContexts = {}
for (const file of program.getSourceFiles().filter(f => f.fileName.endsWith('.controller.ts') && path.resolve(f.fileName).startsWith(root))) {
  for (const cls of file.statements.filter(ts.isClassDeclaration)) {
    for (const method of cls.members.filter(ts.isMethodDeclaration)) {
      const decorators = ts.getDecorators(method) ?? []
      if (!decorators.some(d => /^(Get|Post|Patch|Delete|Put|Head|Options|All)\(/.test(d.expression.getText()))) continue
      const visited = new Set(), methods = [], unresolved = new Set()
      function inspect(node) {
        if (visited.has(node)) return
        visited.add(node)
        const sourceFile = node.getSourceFile()
        const sourceKey = path.relative(root, sourceFile.fileName).replaceAll('\\', '/')
        if (!sourceContexts[sourceKey]) {
          sourceContexts[sourceKey] = sourceFile.statements
            .filter(statement => ts.isImportDeclaration(statement) || ts.isVariableStatement(statement))
            .map(statement => ({ source: location(statement), declaration: statement.getText() }))
        }
        const signature = checker.getSignatureFromDeclaration(node)
        methods.push({
          source: location(node),
          signature: checker.signatureToString(signature, node, typeFlags),
          responseType: checker.typeToString(checker.getReturnTypeOfSignature(signature), node, typeFlags),
          parameters: node.parameters.map(parameter => {
            const type = checker.getTypeAtLocation(parameter)
            const isDto = parameter.type?.getText().endsWith('Dto')
            return {
              name: parameter.name.getText(),
              type: checker.typeToString(type, parameter, typeFlags),
              fields: isDto ? type.getProperties().map(symbol => ({
                name: symbol.name,
                source: symbol.valueDeclaration ? location(symbol.valueDeclaration) : undefined,
                declaration: symbol.valueDeclaration?.getText(),
              })) : undefined,
            }
          }),
          body: node.body?.getText() ?? '',
        })
        function visit(child) {
          if (ts.isCallExpression(child)) {
            const declaration = checker.getResolvedSignature(child)?.declaration
            if (declaration && (ts.isMethodDeclaration(declaration) || ts.isFunctionDeclaration(declaration)) && declaration.body && path.resolve(declaration.getSourceFile().fileName).startsWith(root) && !declaration.getSourceFile().fileName.includes('generated')) inspect(declaration)
            else if (ts.isPropertyAccessExpression(child.expression)) unresolved.add(child.expression.getText())
          }
          ts.forEachChild(child, visit)
        }
        if (node.body) visit(node.body)
      }
      inspect(method)
      routes.push({ controller: cls.name.text, handler: method.name.getText(), source: location(method), decorators: decorators.map(d => d.expression.getText()), methods, unresolved: [...unresolved], review: 'Truy vết tĩnh. Cần kiểm nhánh, Scope query, guard và HTTP trước nghiệm thu.' })
    }
  }
}
fs.writeFileSync('../docs/architecture/g5-api-execution-traces.json', JSON.stringify(routes, null, 2))
fs.writeFileSync('../docs/architecture/g5-api-source-contexts.json', JSON.stringify(sourceContexts, null, 2))
console.log(routes.length + ' handlers traced')
