import { Module } from '@nestjs/common'
import { XacThucModule } from '../xac-thuc'
import { PhanQuyenModule } from '../phan-quyen'
import { NhatKyHeThongController } from './nhat-ky-he-thong.controller'
import { NhatKyHeThongService } from './nhat-ky-he-thong.service'

@Module({ imports: [XacThucModule, PhanQuyenModule], controllers: [NhatKyHeThongController], providers: [NhatKyHeThongService] })
export class NhatKyHeThongModule {}
