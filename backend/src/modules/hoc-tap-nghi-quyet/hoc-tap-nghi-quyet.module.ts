import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common'
import { PhanQuyenModule } from '../phan-quyen'
import { DanhMucNghiepVuModule } from '../cau-hinh-he-thong'
import { DotHocNghiQuyetController } from './dot-hoc/dot-hoc.controller'
import { HocTapNghiQuyetService } from './dot-hoc/dot-hoc.service'
import { CongKhaiDiemDanhController, VanHanhDiemDanhController } from './diem-danh/diem-danh.controller'
import { VanHanhDiemDanhService } from './diem-danh/van-hanh-diem-danh.service'
import { BaoMatDiemDanhService } from './diem-danh/bao-mat-diem-danh.service'
import { GioiHanDiemDanhCongKhaiMiddleware } from './diem-danh/gioi-han-tan-suat-diem-danh.middleware'
import { XuLyYeuCauDiemDanhService } from './diem-danh/yeu-cau-diem-danh.service'
import { DiemDanhThuCongService } from './diem-danh/diem-danh-thu-cong.service'
import { ChotDiemDanhService } from './diem-danh/chot-diem-danh.service'
import { ThongKeHocTapNghiQuyetController } from './thong-ke/thong-ke.controller'
import { ThongKeHocTapNghiQuyetService } from './thong-ke/thong-ke.service'
import { HocTapCaNhanController } from './hoc-tap-ca-nhan/hoc-tap-ca-nhan.controller'
import { HocTapCaNhanService } from './hoc-tap-ca-nhan/hoc-tap-ca-nhan.service'
import { DataTransferModule } from '../data-transfer'
import { XuatKetQuaDiemDanhController } from './diem-danh/xuat-du-lieu-diem-danh.controller'
import { XuatKetQuaDiemDanhService } from './diem-danh/xuat-du-lieu-diem-danh.service'
import { TepDinhKemHocTapController } from './tai-lieu/tai-lieu-hoc-tap.controller'
import { TepDinhKemHocTapService } from './tai-lieu/tai-lieu-hoc-tap.service'
import { PrivateStorageModule } from '../../common/private-storage'
import { CampaignLifecycleScheduler } from './dot-hoc/lich-trinh-vong-doi-dot-hoc'

@Module({ imports: [PhanQuyenModule, DanhMucNghiepVuModule, DataTransferModule, PrivateStorageModule], controllers: [DotHocNghiQuyetController, VanHanhDiemDanhController, CongKhaiDiemDanhController, ThongKeHocTapNghiQuyetController, HocTapCaNhanController, XuatKetQuaDiemDanhController, TepDinhKemHocTapController], providers: [HocTapNghiQuyetService, CampaignLifecycleScheduler, VanHanhDiemDanhService, XuLyYeuCauDiemDanhService, DiemDanhThuCongService, ChotDiemDanhService, ThongKeHocTapNghiQuyetService, HocTapCaNhanService, XuatKetQuaDiemDanhService, TepDinhKemHocTapService, BaoMatDiemDanhService, GioiHanDiemDanhCongKhaiMiddleware] })
export class HocTapNghiQuyetModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(GioiHanDiemDanhCongKhaiMiddleware).forRoutes(CongKhaiDiemDanhController)
  }
}
