import { Module } from '@nestjs/common'
import { XacThucModule } from '../xac-thuc'
import { QuanTriPhanQuyenController } from './quan-tri-phan-quyen.controller'
import { QuanTriPhanQuyenService } from './quan-tri-phan-quyen.service'
import { PhanQuyenGuard } from './phan-quyen.guard'
import { PhanQuyenService } from './phan-quyen.service'

@Module({
  imports: [XacThucModule],
  controllers: [QuanTriPhanQuyenController],
  providers: [PhanQuyenService, PhanQuyenGuard, QuanTriPhanQuyenService],
  exports: [XacThucModule, PhanQuyenService, PhanQuyenGuard],
})
export class PhanQuyenModule {}
