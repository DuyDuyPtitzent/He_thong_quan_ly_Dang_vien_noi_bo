import { Module } from '@nestjs/common'
import { XacThucController } from './xac-thuc.controller'
import { XacThucGuard } from './xac-thuc.guard'
import { XacThucService } from './xac-thuc.service'
import { BamMatKhauService } from './bam-mat-khau'

@Module({
  controllers: [XacThucController],
  providers: [XacThucService, XacThucGuard, BamMatKhauService],
  exports: [XacThucGuard, XacThucService, BamMatKhauService],
})
export class XacThucModule {}
