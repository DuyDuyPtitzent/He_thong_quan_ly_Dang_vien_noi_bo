import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common'
import { XacThucGuard } from '../xac-thuc'
import { PhanQuyenGuard } from './phan-quyen.guard'
import type { MaPermission } from './danh-muc-quyen'
import { PERMISSION_METADATA } from './phan-quyen.types'

/** Protect a route with a system-defined Permission code. */
export const RequirePermission = (maQuyen: MaPermission) =>
  applyDecorators(
    SetMetadata(PERMISSION_METADATA, maQuyen),
    UseGuards(XacThucGuard, PhanQuyenGuard),
  )
