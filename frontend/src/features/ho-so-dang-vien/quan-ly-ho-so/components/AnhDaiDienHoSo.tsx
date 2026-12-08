import { useQuery } from '@tanstack/react-query'
import { ProfileAvatar } from '@/shared/components/ProfileAvatar'
import { hoSoDangVienApi } from '../api/ho-so-dang-vien.api'

export function AnhDaiDienHoSo({ name, profileId, className }: { name: string; profileId: string; className?: string }) {
  const query = useQuery({ queryKey: ['member-profile-avatar', profileId], queryFn: () => hoSoDangVienApi.memberAvatar(profileId), enabled: Boolean(profileId), retry: false, staleTime: 60_000 })
  return <ProfileAvatar name={name} image={query.data} className={className} />
}
