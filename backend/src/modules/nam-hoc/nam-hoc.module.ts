import { Module } from '@nestjs/common'
import { XacThucModule } from '../xac-thuc'
import { PhanQuyenModule } from '../phan-quyen'
import { NamHocController } from './nam-hoc.controller'
import { NamHocService } from './nam-hoc.service'

@Module({ imports: [XacThucModule, PhanQuyenModule], controllers: [NamHocController], providers: [NamHocService] })
export class NamHocModule {}
