'use client'

import { Table, Text, ScrollArea, Badge } from '@mantine/core'
import type { LocationHistoryOutput } from '~/server/router/location'

type Props = {
  locations: LocationHistoryOutput
  isLoading: boolean
}

export function LocationHistory({ locations, isLoading }: Props) {
  if (isLoading && locations.length === 0) {
    return <Text c="gray.6">読み込み中...</Text>
  }

  if (locations.length === 0) {
    return <Text c="gray.6">位置履歴がありません</Text>
  }

  return (
    <ScrollArea h={400}>
      <Table striped highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>#</Table.Th>
            <Table.Th>日時</Table.Th>
            <Table.Th>緯度</Table.Th>
            <Table.Th>経度</Table.Th>
            <Table.Th>精度</Table.Th>
            <Table.Th>速度</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {locations.map((location, index) => (
            <Table.Tr key={location.id}>
              <Table.Td>
                {index === 0 ? (
                  <Badge color="red" size="xs">
                    NEW
                  </Badge>
                ) : (
                  <Text size="xs" c="gray.5">
                    {index + 1}
                  </Text>
                )}
              </Table.Td>
              <Table.Td>
                <Text size="sm">
                  {new Date(location.timestamp).toLocaleString('ja-JP')}
                </Text>
              </Table.Td>
              <Table.Td>
                <Text size="sm" ff="monospace">
                  {location.latitude.toFixed(6)}
                </Text>
              </Table.Td>
              <Table.Td>
                <Text size="sm" ff="monospace">
                  {location.longitude.toFixed(6)}
                </Text>
              </Table.Td>
              <Table.Td>
                {location.accuracy ? (
                  <Text size="sm">{location.accuracy.toFixed(1)}m</Text>
                ) : (
                  <Text size="sm" c="gray.5">
                    -
                  </Text>
                )}
              </Table.Td>
              <Table.Td>
                {location.speed ? (
                  <Text size="sm">
                    {(location.speed * 3.6).toFixed(1)} km/h
                  </Text>
                ) : (
                  <Text size="sm" c="gray.5">
                    -
                  </Text>
                )}
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </ScrollArea>
  )
}
