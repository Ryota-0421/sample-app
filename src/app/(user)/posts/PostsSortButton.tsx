'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import type { RouteLiteral } from 'nextjs-routes'
import { ActionIcon } from '@mantine/core'
import { IconSortAscending, IconSortDescending } from '@tabler/icons-react'
import { UI_CONSTANTS } from '@/const/ui'

type SortField = 'title' | 'createdAt' | 'updatedAt'

type PostsSortButtonProps = {
  field: SortField
}

export function PostsSortButton({ field }: PostsSortButtonProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const currentSortField = searchParams.get('sortField') || 'createdAt'
  const currentSortOrder = searchParams.get('sortOrder') || 'desc'

  const handleSort = () => {
    const params = new URLSearchParams(searchParams.toString())

    if (currentSortField === field) {
      params.set('sortOrder', currentSortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      params.set('sortField', field)
      params.set('sortOrder', 'asc')
    }

    params.delete('page')
    router.push(`${pathname}?${params.toString()}` as RouteLiteral, {
      scroll: false
    })
  }

  const isActive = currentSortField === field

  return (
    <ActionIcon variant="subtle" size="xs" onClick={handleSort}>
      {isActive && currentSortOrder === 'desc' ? (
        <IconSortDescending size={UI_CONSTANTS.ICON_SIZE.MEDIUM} />
      ) : (
        <IconSortAscending size={UI_CONSTANTS.ICON_SIZE.MEDIUM} />
      )}
    </ActionIcon>
  )
}
