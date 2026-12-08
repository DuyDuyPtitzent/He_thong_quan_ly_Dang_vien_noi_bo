import { Module } from '@nestjs/common'
import { CauHinhModule } from './common/config/config.module'
import { CoSoDuLieuModule } from './infrastructure/database/database.module'
import { XacThucModule } from './modules/xac-thuc'
import { PhanQuyenModule } from './modules/phan-quyen'
import { ToChucModule } from './modules/to-chuc/to-chuc.module'
import { SucKhoeModule } from './modules/health/health.module'
import { TaiKhoanModule } from './modules/tai-khoan/tai-khoan.module'
import { HoSoDangVienModule } from './modules/ho-so-dang-vien/ho-so-dang-vien.module'
import { NamHocModule } from './modules/nam-hoc/nam-hoc.module'
import { NhatKyHeThongModule } from './modules/nhat-ky-he-thong/nhat-ky-he-thong.module'
import { HocTapNghiQuyetModule } from './modules/hoc-tap-nghi-quyet/hoc-tap-nghi-quyet.module'
import { DanhMucNghiepVuModule } from './modules/cau-hinh-he-thong'

@Module({
  imports: [CauHinhModule, CoSoDuLieuModule, XacThucModule, PhanQuyenModule, ToChucModule, TaiKhoanModule, HoSoDangVienModule, NamHocModule, NhatKyHeThongModule, SucKhoeModule, DanhMucNghiepVuModule, HocTapNghiQuyetModule],
})
export class UngDungModule {}
