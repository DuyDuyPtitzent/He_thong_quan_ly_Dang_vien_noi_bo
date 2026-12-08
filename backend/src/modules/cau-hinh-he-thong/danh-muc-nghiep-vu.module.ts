import { Module } from '@nestjs/common'
import { PhanQuyenModule } from '../phan-quyen'
import { DanhMucNghiepVuController } from './danh-muc-nghiep-vu.controller'
import { DanhMucNghiepVuService } from './danh-muc-nghiep-vu.service'

@Module({ imports: [PhanQuyenModule], controllers: [DanhMucNghiepVuController], providers: [DanhMucNghiepVuService], exports: [DanhMucNghiepVuService] })
export class DanhMucNghiepVuModule {}
