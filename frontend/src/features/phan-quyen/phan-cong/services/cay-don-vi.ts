import type { NutDonVi } from '../../types/phan-quyen.types'

export function lamPhangCayDonVi(
  nodes: NutDonVi[],
  level = 0,
): Array<NutDonVi & { level: number }> {
  return nodes.flatMap((node) => [
    { ...node, level },
    ...lamPhangCayDonVi(node.donViCon ?? [], level + 1),
  ])
}
