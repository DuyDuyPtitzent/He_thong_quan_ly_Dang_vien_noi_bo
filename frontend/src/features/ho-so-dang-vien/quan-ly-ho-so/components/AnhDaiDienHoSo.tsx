import { useQuery } from '@tanstack/react-query'
import { ProfileAvatar } from '@/shared/components/ProfileAvatar'
import { hoSoDangVienApi } from '../api/ho-so-dang-vien.api'

export function AnhDaiDienHoSo({ name, maHoSo, className }: { name: string; maHoSo: string; className?: string }) {
  const query = useQuery({ queryKey: ['member-profile-avatar', maHoSo], queryFn: () => hoSoDangVienApi.anhDaiDienHoSo(maHoSo), enabled: Boolean(maHoSo), retry: false, staleTime: 60_000 })
  return <ProfileAvatar name={name} image={query.data} className={className} />
}
