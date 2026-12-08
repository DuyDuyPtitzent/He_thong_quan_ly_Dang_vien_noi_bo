import { Module } from '@nestjs/common'
import { PhanQuyenModule } from '../phan-quyen'
import { ToChucController } from './to-chuc.controller'
import { ToChucService } from './to-chuc.service'

@Module({
  imports: [PhanQuyenModule],
  controllers: [ToChucController],
  providers: [ToChucService],
})
export class ToChucModule {}
