import type { AssignmentEntry } from '../api/sessions.api'

export const responsibleAssignmentTask = 'QUAN_LY_DIEM_DANH'

export function toLocalDateTime(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function toIsoDateTime(value: string) {
  return new Date(value).toISOString()
}

export function isValidSessionSchedule(start: string, end: string) {
  const from = new Date(start).getTime()
  const to = new Date(end).getTime()
  return Number.isFinite(from) && Number.isFinite(to) && from < to
}

export function isValidPlannedAttendanceWindow(sessionStart: string, sessionEnd: string, opensAt: string, closesAt: string) {
  const sessionFrom = new Date(sessionStart).getTime()
  const sessionTo = new Date(sessionEnd).getTime()
  const open = new Date(opensAt).getTime()
  const close = new Date(closesAt).getTime()
  return Number.isFinite(sessionFrom) && Number.isFinite(sessionTo) && Number.isFinite(open) && Number.isFinite(close)
    && sessionFrom < sessionTo && sessionFrom <= open && open < close && close <= sessionTo
}

type AssignmentApi = Pick<typeof import('../api/sessions.api').sessionsApi, 'createAssignment' | 'revokeAssignment'>
export type AssignmentSyncFailure = { maTaiKhoan: string; thaoTac: 'them' | 'thu_hoi'; error: unknown }
export type AssignmentSyncResult = { daThayDoi: number; thatBai: AssignmentSyncFailure[] }

/** Reconcile only the active attendance-management duty. Revocation preserves audit history in the backend. */
export async function reconcileResponsibleAssignments(
  sessionId: string,
  current: AssignmentEntry[],
  desiredAccountIds: string[],
  api: AssignmentApi,
): Promise<AssignmentSyncResult> {
  const desired = new Set(desiredAccountIds)
  const active = current.filter(row => row.nhiemVu === responsibleAssignmentTask && row.dangHieuLuc)
  const currentIds = new Set(active.map(row => row.maTaiKhoan))
  const toRevoke = active.filter(row => !desired.has(row.maTaiKhoan))
  const toCreate = [...desired].filter(id => !currentIds.has(id))
  const result: AssignmentSyncResult = { daThayDoi: 0, thatBai: [] }

  for (const row of toRevoke) {
    try {
      await api.revokeAssignment(sessionId, row.ma)
      result.daThayDoi += 1
    } catch (error) {
      result.thatBai.push({ maTaiKhoan: row.maTaiKhoan, thaoTac: 'thu_hoi', error })
    }
  }
  for (const maTaiKhoan of toCreate) {
    try {
      await api.createAssignment(sessionId, { maTaiKhoan, nhiemVu: responsibleAssignmentTask })
      result.daThayDoi += 1
    } catch (error) {
      result.thatBai.push({ maTaiKhoan, thaoTac: 'them', error })
    }
  }
  return result
}
