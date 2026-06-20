'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import type { RouteLiteral } from 'nextjs-routes'
import { ActionIcon } from '@mantine/core'
import { IconSortAscending, IconSortDescending } from '@tabler/icons-react'
import { UI_CONSTANTS } from '@/const/ui'

type SortField = 'title' | 'author' | 'createdAt' | 'updatedAt'

type AdminPostsSortButtonProps = {
  field: SortField
}

export function AdminPostsSortButton({ field }: AdminPostsSortButtonProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const currentSortField = searchParams.get('sortField') || 'createdAt'
  const currentSortOrder = searchParams.get('sortOrder') || 'desc'

  const handleSort = () => {
    const params = new URLSearchParams(searchParams.toString())

    if (currentSortField === field) {
      // 同じフィールドの場合は順序を反転
      params.set('sortOrder', currentSortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      // 別のフィールドの場合は昇順でセット
      params.set('sortField', field)
      params.set('sortOrder', 'asc')
    }

    // ページをリセット
    params.delete('page')

    router.push(`${pathname}?${params.toString()}` as RouteLiteral)
  }

  const isActive = currentSortField === field

  return (
    <ActionIcon variant="subtle" size="sm" onClick={handleSort}>
      {isActive && currentSortOrder === 'asc' ? (
        <IconSortAscending size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />
      ) : (
        <IconSortDescending size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />
      )}
    </ActionIcon>
  )
}
