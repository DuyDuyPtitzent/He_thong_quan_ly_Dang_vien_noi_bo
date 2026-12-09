# Quality Gate tại máy phát triển

## Chạy

Tại thư mục gốc repository trên Windows PowerShell:

```powershell
& .\scripts\quality-check.ps1
```

Script chạy các bước frontend và backend theo package manager npm đang dùng trong hai package. Script tiếp tục qua các bước để thu thập toàn bộ kết quả và trả exit code `1` nếu bất kỳ bước nào thất bại; chỉ trả `0` khi tất cả đều thành công.

Frontend bao gồm architecture fitness/check, lint, typecheck, toàn bộ Vitest và production build. Backend gồm architecture fitness/check, typecheck và build, sau đó chạy scripts/test-postgres-disposable.ps1 để chạy đầy đủ Backend Vitest và Playwright E2E có xác thực. Mỗi bước có deadline 30 phút, lỗi hoặc timeout được thu vào báo cáo và exit code 1.

Runner disposable tạo container postgres:17-alpine với DB/role duy nhất, loopback random port, tmpfs và secret mới. Runner xác nhận danh tính, áp 30 migration hiện có, bật hai cờ integration, tạo tài khoản E2E với mật khẩu băm thật, chạy Backend trên port riêng, chạy browser rồi dừng API/container. Cần Docker Engine và quyền truy cập named pipe. Thực thi runner bằng tiến trình PowerShell riêng để giới hạn các biến môi trường vào lượt kiểm thử.

## Điều kiện và giới hạn

- Cài dependency riêng bằng `npm ci` trong `frontend/` và `backend/` trước khi chạy.
- E2E yêu cầu Chromium của Playwright đã cài vào đường dẫn ổn định `frontend/node_modules/.cache/ms-playwright`; có thể cài bằng `$env:PLAYWRIGHT_BROWSERS_PATH=(Join-Path (Get-Location) 'frontend/node_modules/.cache/ms-playwright'); npx --prefix frontend playwright install chromium`.
- Runner chờ endpoint sức khỏe Backend trước khi khởi động E2E. Vite dùng entry node trực tiếp, strictPort và không tái sử dụng server của lượt khác.
- Kiểm thử trang quản trị sau đăng nhập cần tài khoản và phiên kiểm thử được cấp phép; quality gate không tạo token, dữ liệu hay cơ chế bypass xác thực.
- PostgreSQL integration chỉ chạy khi bật biến `CHAY_KIEM_THU_POSTGRES=1` (và `CHAY_KIEM_THU_NAM_HOC_HTTP=1` cho suite năm học), trỏ tới database kiểm thử riêng. Không trỏ tới production hoặc database phát triển có dữ liệu cần giữ.
- Repo chưa có CI workflow được quản lý bởi Git. Script này là local gate; nó không bật CI, branch protection hay merge gate.
- Chưa có formatter check thống nhất trong hai package; `format` hiện là lệnh ghi của Prettier ở frontend, vì vậy script không gọi lệnh đó để tránh thay đổi file trong lúc kiểm tra.

## Tích hợp CI sau này

Khi chủ dự án chọn nền tảng CI, job có thể checkout repository, cài Node theo `engines` backend, chạy `npm ci` trong từng package và gọi cùng script PowerShell trên Windows runner, hoặc gọi các lệnh tương ứng theo thứ tự trong pipeline của nền tảng được chọn. Cần bổ sung secrets/fixture kiểm thử qua cơ chế CI được duyệt và giữ E2E sau đăng nhập tách khỏi job không có tài khoản thử nghiệm.

## Checkpoint kết thúc V1.0 — 2026-12-09

Gate9/9 exit0, FE158/158, BE379/379 không skip, Playwright3/3 trên DB disposable. Log/hash/exit và phạm vi bằng chứng tại v1-final-verification.json. Chỉ công bố đúng lớp kiểm thử;379 gồm cả unit/controller double. Các giới hạn được chấp nhận và AC-02/03 hoãn ghi trong v1-acceptance.md/v1-technical-debt.md, không suy gate xanh thành phê duyệt toàn bộ policy.
