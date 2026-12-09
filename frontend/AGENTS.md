# Frontend architecture rules

- Follow the root `AGENTS.md` and `docs/architecture.md`; this file adds feature-boundary rules.
- These rules apply to fixes and new features after V1 closure. UI decisions follow the current session's selected Assignment, matrix Permission and Scope; never infer access from a role title. A cached result or existing record is not authority to expose data, and UI checks never replace server authorization. Preserve the approved special policies and the AC-02/AC-03 deferrals documented in `docs/architecture/authorization-rules.md`.
- `app` composes routes/providers; `core` owns HTTP/session/application infrastructure; `layouts` owns application frames; `shared` contains business-neutral UI; each feature owns its API and business presentation.
- Do not import a feature from `core` or `shared`. Features may use another feature only through its documented `index.ts` public API. Keep route composition in `app`.
- Do not create barrel files at every folder. Publish only stable contracts needed by real consumers; avoid internal imports through a barrel.
- Keep APIs independent of UI components. Keep pure mapping/formatting in services and page components focused on orchestration.
- Place new code by business domain, then independent function, then technical layer. A domain with several workflows must not collect unrelated pages, forms and adapters in one domain-level components/pages directory. Create a layer only when it contains code. Shared domain types/adapters may live at the lowest common domain ancestor when several workflows really consume the same contract.
- A new page should identify its workflow, existing sidebar group, API owner, Permission and supported Assignment Scopes before implementation. Reuse the current query client, HTTP client, page primitives and theme tokens. Extract a component for an independent interaction or state lifecycle; keep tightly coupled orchestration together. Apply SOLID, DRY, KISS and YAGNI through explicit responsibilities and real consumers.
- Check static imports, re-exports, relative/alias paths and literal dynamic imports with architecture fixtures. Review computed dynamic imports and cache invalidation on Assignment changes manually. Keep an explicit dependency reason for each cross-feature public API consumer.
- Preserve URL routes, API contracts, Permission/Scope checks, visual layout and interaction during structural changes.
- Business directories use Vietnamese without diacritics in `kebab-case`; React component filenames use Vietnamese without diacritics in `PascalCase`. Business identifiers use Vietnamese without diacritics; React hooks retain the `use` prefix. Keep technical directories, framework/library APIs, and shadcn/ui primitive names unchanged. Preserve identifiers that affect contracts, serialization, reflection, injection, OpenAPI or framework lifecycle.
- Run `npm run architecture:check` for feature-boundary changes, then targeted typecheck/tests/build. Playwright UI review is required only when the rendered interface or interaction changes.

## Quy chuẩn chọn dữ liệu bắt buộc

Trước khi sửa UI, tra [mục lục luật UI](../docs/ui-rules/README.md) và đọc luật của màn hình liên quan. Luật đặc thù được duyệt ở đó bổ sung khuôn trang chung; không nhân bản nội dung luật vào nhiều file. Khi đổi quyết định UI, cập nhật nguồn luật, kiểm thử và liên kết cùng thay đổi. `SESSION_HANDOFF.md` chỉ ghi lịch sử/evidence, không thay thế luật hiện hành.

- UI-SELECT-001: Giữ Select thường cho danh sách ngắn, single và không cần tìm kiếm.
- UI-SELECT-002: Danh sách dài/tên dài/danh mục động dùng Select searchable (Command/Popover chung), Combobox hoặc OrganizationUnitPicker hiện có.
- UI-SELECT-003: Chọn nhiều dùng OrganizationUnitMultiPicker hoặc Combobox multiple hiện có; có tìm kiếm, selected state, bỏ từng mục và xóa hết, tóm tắt số lượng.
- UI-SELECT-004: Cây tổ chức giữ ID và cấp/breadcrumb trong label/keywords; trùng tên phải thêm đường dẫn hoặc mã; không tự chọn con khi chọn cha.
- UI-SELECT-005: Mở rộng shared trước khi tạo mới; không sao chép xử lý tìm kiếm/keyboard vào feature.
- UI-SELECT-006: Không chuyển single thành array nếu contract nghiệp vụ chưa cho phép.
- UI-SELECT-007: Dữ liệu phân trang dùng tìm kiếm Backend/debounce/loading/load-more. Không coi dữ liệu trang đầu là danh sách đầy đủ; không tải vô hạn.
- UI-SELECT-008: Kiểm tra bàn phím, Escape/focus, tiếng Việt không dấu, rỗng/loading, responsive Light/Dark và portal trong Sheet/Dialog; chỉ dùng theme tokens.
- UI-SELECT-009: Quy tắc áp dụng cả chức năng cũ và mọi chức năng mới/sửa đổi. Inventory tại docs/design-system-select-inventory.tsv; cập nhật khi thêm trường.
