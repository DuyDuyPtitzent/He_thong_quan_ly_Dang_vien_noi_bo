import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { fileURLToPath } from 'node:url'

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceRoot = path.resolve(process.env.API_INVENTORY_SOURCE_ROOT ?? path.join(backendRoot, 'src'))
const outputPath = path.resolve(process.env.API_INVENTORY_OUTPUT ?? path.join(backendRoot, '../docs/architecture/api-contract-inventory.md'))
const httpMethods = new Map([['Get', 'GET'], ['Post', 'POST'], ['Put', 'PUT'], ['Patch', 'PATCH'], ['Delete', 'DELETE'], ['Options', 'OPTIONS'], ['Head', 'HEAD'], ['All', 'ALL']])
const statuses = new Map([['OK', 200], ['CREATED', 201], ['ACCEPTED', 202], ['NO_CONTENT', 204], ['BAD_REQUEST', 400], ['UNAUTHORIZED', 401], ['FORBIDDEN', 403], ['NOT_FOUND', 404], ['CONFLICT', 409], ['TOO_MANY_REQUESTS', 429]])
const controllers = []

function filesUnder(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name)
    return entry.isDirectory() ? filesUnder(absolute) : entry.name.endsWith('.controller.ts') ? [absolute] : []
  })
}
function decoratorName(decorator) {
  const expression = decorator.expression
  return ts.isCallExpression(expression) && ts.isIdentifier(expression.expression) ? expression.expression.text : ts.isIdentifier(expression) ? expression.text : ''
}
function callArgs(decorator) {
  const expression = decorator.expression
  return ts.isCallExpression(expression) ? expression.arguments : []
}
function literal(node) {
  return node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : ''
}
function decoratorValue(decorator) {
  return callArgs(decorator).map((arg) => literal(arg) || (ts.isIdentifier(arg) ? arg.text : ts.isPropertyAccessExpression(arg) ? arg.name.text : '')).filter(Boolean)
}
function routeParameter(parameter) {
  const decorators = ts.canHaveDecorators(parameter) ? ts.getDecorators(parameter) ?? [] : []
  const decorator = decorators[0]
  if (!decorator) return null
  const name = decoratorName(decorator)
  if (!['Body', 'Query', 'Param', 'Headers', 'UploadedFile', 'Req', 'Res'].includes(name)) return null
  const value = literal(callArgs(decorator)[0])
  const type = parameter.type?.getText() ?? 'unknown'
  return `${name}${value ? `(${value})` : ''}: ${type}`
}
function serviceCalls(method) {
  const found = new Set()
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && ts.isPropertyAccessExpression(node.expression.expression) && ts.isThis(node.expression.expression.expression)) {
      const service = node.expression.expression.name.text
      const operation = node.expression.name.text
      if (!['setHeader', 'status', 'send', 'json'].includes(operation)) found.add(`${service}.${operation}()`)
    }
    ts.forEachChild(node, visit)
  }
  visit(method)
  return [...found].join(', ')
}

for (const file of filesUnder(path.join(sourceRoot, 'modules'))) {
  const source = fs.readFileSync(file, 'utf8')
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  for (const statement of ast.statements) {
    if (!ts.isClassDeclaration(statement) || !statement.name) continue
    const classDecorators = ts.canHaveDecorators(statement) ? ts.getDecorators(statement) ?? [] : []
    const controller = classDecorators.find((item) => decoratorName(item) === 'Controller')
    if (!controller) continue
    const prefix = literal(callArgs(controller)[0]).replace(/^\/+|\/+$/g, '')
    const guards = classDecorators.filter((item) => decoratorName(item) === 'UseGuards').flatMap(decoratorValue)
    const moduleName = path.relative(path.join(sourceRoot, 'modules'), file).split(path.sep)[0]
    for (const member of statement.members) {
      if (!ts.isMethodDeclaration(member) || !member.name) continue
      const decorators = ts.canHaveDecorators(member) ? ts.getDecorators(member) ?? [] : []
      const route = decorators.find((item) => httpMethods.has(decoratorName(item)))
      if (!route) continue
      const methodName = decoratorName(route)
      const routePath = literal(callArgs(route)[0]).replace(/^\/+|\/+$/g, '')
      const segments = [prefix, routePath].filter(Boolean)
      const routeUrl = `/${['api/v1', ...segments].join('/')}`.replace(/\/+/g, '/')
      const methodGuards = decorators.filter((item) => decoratorName(item) === 'UseGuards').flatMap(decoratorValue)
      const permissionDecorators = [...classDecorators, ...decorators].filter((item) => decoratorName(item) === 'RequirePermission')
      const permissions = permissionDecorators.flatMap((item) => callArgs(item).map(literal)).filter(Boolean)
      const statusDecorator = decorators.find((item) => decoratorName(item) === 'HttpCode')
      let status = methodName === 'Post' ? 201 : 200
      if (statusDecorator) {
        const argument = callArgs(statusDecorator)[0]
        status = ts.isNumericLiteral(argument) ? Number(argument.text) : ts.isPropertyAccessExpression(argument) ? statuses.get(argument.name.text) ?? 'động' : 'động'
      }
      const parameters = member.parameters.map(routeParameter).filter(Boolean)
      const service = serviceCalls(member)
      const explicitReturn = member.type?.getText() ?? ''
      const response = decorators.some((item) => decoratorName(item) === 'Res') || member.parameters.some((parameter) => (ts.canHaveDecorators(parameter) ? ts.getDecorators(parameter) ?? [] : []).some((item) => decoratorName(item) === 'Res'))
        ? 'Dùng @Res; kiểm tra nội dung/header trong controller'
        : explicitReturn || `Suy luận từ handler${service ? ` (${service})` : ''}`
      controllers.push({ moduleName, controller: statement.name.text, method: httpMethods.get(methodName), routeUrl, handler: member.name.getText(), parameters: parameters.join('; ') || '—', guards: [...guards, ...methodGuards].join(', ') || '—', permissions: permissions.join(', ') || 'Cần truy vết trong service', status, response })
    }
  }
}

controllers.sort((a, b) => a.routeUrl.localeCompare(b.routeUrl) || a.method.localeCompare(b.method) || a.controller.localeCompare(b.controller))
const escape = (value) => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
const rows = controllers.map((item) => `| ${[item.moduleName, item.controller, item.method, item.routeUrl, item.handler, item.parameters, item.guards, item.permissions, item.status, item.response, 'Chưa đối chiếu: lần theo service authorization/scope'].map(escape).join(' | ')} |`)
const document = `# Inventory contract HTTP Backend (sinh từ controller)\n\n> Tạo bằng \`npm run api:inventory\`. Đây là structural inventory, không phải phê duyệt hoàn tất contract. Route, method, path parameters, decorators, guard metadata, DTO parameter type và HTTP default/\`@HttpCode\` được lấy từ controller. Request/response schema, Permission được kiểm tra bên trong service, Scope, status theo exception, serializer và OpenAPI cần review từng luồng. Ô chưa xác minh được ghi rõ; không suy diễn từ decorator.\n\n- Route root hiện hành trong \`src/main.ts\`: \`/api/v1\`.\n- HTTP method routes: **${controllers.length}**. Các \`@Controller(...)\` prefix là khai báo nhóm route, không phải endpoint.\n- POST mặc định 201, method khác 200 theo NestJS; giá trị tường minh được lấy từ \`@HttpCode\`. Các response lỗi phụ thuộc exception/filter và chưa liệt kê trong bảng.\n- Scope là cơ chế theo nghiệp vụ; cần lần từ controller đến service/query/transaction và test.\n\n| Module | Controller | Method | Đường dẫn | Handler | Path/query/body/header/file/request parameters | Guards | Permission decorator / service | HTTP success status | Response evidence | Scope (service review) |\n|---|---|---|---|---|---|---|---|---:|---|---|\n${rows.join('\n')}\n`
fs.writeFileSync(outputPath, document)
console.log(`Generated ${controllers.length} Backend HTTP route rows at ${path.relative(backendRoot, outputPath)}.`)
