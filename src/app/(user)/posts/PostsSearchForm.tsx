'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import type { RouteLiteral } from 'nextjs-routes'
import { TextInput, Group, Select } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { PAGINATION } from '@/const/pagination'
import { UI_CONSTANTS } from '@/const/ui'
import { useCallback } from 'react'

export function PostsSearchForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const search = searchParams.get('search') || ''
  const pageSize =
    searchParams.get('pageSize') || String(PAGINATION.DEFAULT_PAGE_SIZE)

  const updateSearchParams = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) {
        params.set(key, value)
      } else {
        params.delete(key)
      }
      if (key === 'search' || key === 'pageSize') {
        params.delete('page')
      }
      router.push(`${pathname}?${params.toString()}` as RouteLiteral, {
        scroll: false
      })
    },
    [router, searchParams, pathname]
  )

  return (
    <Group mb="md" justify="space-between">
      <TextInput
        placeholder="タイトルまたは内容で検索"
        leftSection={<IconSearch size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />}
        defaultValue={search}
        onChange={(e) => updateSearchParams('search', e.target.value)}
        w="100%"
        maw={UI_CONSTANTS.INPUT_WIDTH.SEARCH}
      />
      <Select
        value={pageSize}
        onChange={(value) =>
          updateSearchParams(
            'pageSize',
            value || String(PAGINATION.DEFAULT_PAGE_SIZE)
          )
        }
        data={PAGINATION.PAGE_SIZE_OPTIONS}
        w={UI_CONSTANTS.INPUT_WIDTH.SELECT_SMALL}
      />
    </Group>
  )
}
