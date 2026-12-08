import { useQuery } from '@tanstack/react-query'
import { ProfileAvatar } from '@/shared/components/ProfileAvatar'
import { hoSoCaNhanApi } from '../api/ho-so-ca-nhan.api'

export function AnhDaiDienCaNhan({ name, className }: { name: string; className?: string }) {
  const query = useQuery({ queryKey: ['member-profile-avatar', 'me'], queryFn: hoSoCaNhanApi.avatar, retry: false, staleTime: 60_000 })
  return <ProfileAvatar name={name} image={query.data} className={className} />
}
