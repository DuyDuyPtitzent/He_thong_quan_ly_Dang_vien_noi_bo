import { Module } from '@nestjs/common'
import { XacThucModule } from '../xac-thuc'
import { PhanQuyenModule } from '../phan-quyen'
import { DataTransferModule } from '../data-transfer'
import { TaiKhoanController } from './tai-khoan.controller'
import { TaiKhoanService } from './tai-khoan.service'

@Module({
  imports: [XacThucModule, PhanQuyenModule, DataTransferModule],
  controllers: [TaiKhoanController],
  providers: [TaiKhoanService],
})
export class TaiKhoanModule {}
