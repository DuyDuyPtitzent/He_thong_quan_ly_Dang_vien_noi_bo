import { Module } from '@nestjs/common'
import { XacThucModule } from '../xac-thuc'
import { PhanQuyenModule } from '../phan-quyen'
import { HoSoDangVienController } from './ho-so-dang-vien.controller'
import { HoSoDangVienService } from './ho-so-dang-vien.service'
import { YeuCauCapNhatHoSoService } from './cap-nhat-ho-so.service'
import { TaiLieuHoSoService } from './tai-lieu-ho-so.service'
import { DataTransferModule } from '../data-transfer'
import { PrivateStorageModule } from '../../common/private-storage'

@Module({ imports: [XacThucModule, PhanQuyenModule, DataTransferModule, PrivateStorageModule], controllers: [HoSoDangVienController], providers: [HoSoDangVienService, YeuCauCapNhatHoSoService, TaiLieuHoSoService] })
export class HoSoDangVienModule {}
