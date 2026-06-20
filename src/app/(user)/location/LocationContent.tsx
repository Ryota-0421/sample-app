'use client'

import { useState } from 'react'
import {
  Box,
  Title,
  Stack,
  Card,
  Text,
  Group,
  Badge,
  Alert,
  Switch,
  Loader,
  ActionIcon,
  SimpleGrid,
  UnstyledButton
} from '@mantine/core'
import {
  IconMapPin,
  IconInfoCircle,
  IconRefresh,
  IconUser
} from '@tabler/icons-react'
import dynamic from 'next/dynamic'
import { LocationHistory } from './LocationHistory'
import { clientApi } from '~/lib/trpc/client-api'
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  TapReaction,
  SlideSwitch
} from '@/components/animation'

// Leaflet requires client-side rendering
const LocationMap = dynamic(() => import('./LocationMap'), {
  ssr: false,
  loading: () => (
    <Box h={400} bg="gray.1" style={{ borderRadius: 8 }}>
      <Text ta="center" pt={180} c="gray.6">
        地図を読み込み中...
      </Text>
    </Box>
  )
})

const POLLING_INTERVAL = 5000 // 5秒

export function LocationContent() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [isRealtime, setIsRealtime] = useState(true)

  // Get users with location data
  const { data: usersData, isLoading: isLoadingUsers } =
    clientApi.location.data.getUsersWithLocations.useQuery(undefined, {
      refetchInterval: isRealtime ? POLLING_INTERVAL * 3 : false,
      staleTime: 0
    })

  // Get location data for selected user
  const {
    data: latestLocation,
    isLoading: isLoadingLatest,
    isFetching: isFetchingLatest,
    refetch: refetchLatest
  } = clientApi.location.data.getLatestByUserId.useQuery(
    { userId: selectedUserId ?? '' },
    {
      enabled: !!selectedUserId,
      refetchInterval: isRealtime ? POLLING_INTERVAL : false,
      refetchIntervalInBackground: true,
      staleTime: 0,
      gcTime: 0,
      structuralSharing: false,
      refetchOnWindowFocus: true
    }
  )

  const {
    data: historyData,
    isLoading: isLoadingHistory,
    isFetching: isFetchingHistory,
    dataUpdatedAt,
    refetch: refetchHistory
  } = clientApi.location.data.getHistoryByUserId.useQuery(
    { userId: selectedUserId ?? '', limit: 100 },
    {
      enabled: !!selectedUserId,
      refetchInterval: isRealtime ? POLLING_INTERVAL : false,
      refetchIntervalInBackground: true,
      staleTime: 0,
      gcTime: 0,
      structuralSharing: false,
      refetchOnWindowFocus: true
    }
  )

  const isFetching = isFetchingLatest || isFetchingHistory

  // Manual refresh
  const handleRefresh = () => {
    refetchLatest()
    refetchHistory()
  }

  return (
    <Box p="xl">
      <FadeIn>
        <Group mb="lg" justify="space-between">
          <Group>
            <IconMapPin size={28} />
            <Title order={2}>位置情報</Title>
            <Badge color="orange" variant="light">
              DEV
            </Badge>
          </Group>
          <Group>
            {isFetching && <Loader size="xs" />}
            {dataUpdatedAt > 0 && (
              <Text size="xs" c="gray.5">
                取得: {new Date(dataUpdatedAt).toLocaleTimeString('ja-JP')}
              </Text>
            )}
            <TapReaction>
              <ActionIcon
                variant="light"
                onClick={handleRefresh}
                disabled={!selectedUserId || isFetching}
                title="手動更新"
              >
                <IconRefresh size={18} />
              </ActionIcon>
            </TapReaction>
            <Switch
              label="自動更新"
              checked={isRealtime}
              onChange={(e) => setIsRealtime(e.currentTarget.checked)}
            />
          </Group>
        </Group>
      </FadeIn>

      <Stack gap="lg">
        {/* User Selection */}
        {isLoadingUsers ? (
          <Text c="gray.6">ユーザー読み込み中...</Text>
        ) : usersData && usersData.length > 0 ? (
          <StaggerContainer>
            <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
              {usersData.map((user) => (
                <StaggerItem key={user.userId}>
                  <TapReaction>
                    <UnstyledButton
                      onClick={() => setSelectedUserId(user.userId)}
                      style={{ width: '100%' }}
                    >
                      <Card
                        shadow="sm"
                        padding="md"
                        radius="md"
                        withBorder
                        style={{
                          borderColor:
                            selectedUserId === user.userId
                              ? '#228be6'
                              : undefined,
                          borderWidth: selectedUserId === user.userId ? 2 : 1
                        }}
                      >
                        <Group>
                          <IconUser
                            size={24}
                            color={
                              selectedUserId === user.userId
                                ? '#228be6'
                                : '#868e96'
                            }
                          />
                          <Box>
                            <Text size="sm" fw={500} truncate>
                              {user.userId.slice(0, 12)}
                              ...
                            </Text>
                            <Group gap="xs">
                              <Badge size="xs" color="blue" variant="light">
                                {user.locationCount}件
                              </Badge>
                              {user.lastTimestamp && (
                                <Text size="xs" c="gray.5">
                                  {new Date(user.lastTimestamp).toLocaleString(
                                    'ja-JP'
                                  )}
                                </Text>
                              )}
                            </Group>
                          </Box>
                        </Group>
                      </Card>
                    </UnstyledButton>
                  </TapReaction>
                </StaggerItem>
              ))}
            </SimpleGrid>
          </StaggerContainer>
        ) : (
          <Alert
            icon={<IconInfoCircle size={16} />}
            color="blue"
            variant="light"
          >
            位置データがあるユーザーがいません。モバイルアプリで位置追跡を有効にしてください。
          </Alert>
        )}

        {selectedUserId && (
          <SlideSwitch switchKey={selectedUserId}>
            {/* Map with Latest Location */}
            <Card shadow="sm" padding="lg" radius="md" withBorder>
              <Group justify="space-between" mb="md">
                <Group>
                  <Text fw={500} size="lg">
                    現在地
                  </Text>
                  {isRealtime && (
                    <Badge color="green" variant="dot" size="sm">
                      LIVE
                    </Badge>
                  )}
                </Group>
                <Group gap="md">
                  {historyData && (
                    <Text size="sm" c="gray.6">
                      {historyData.length}件
                    </Text>
                  )}
                  {latestLocation && (
                    <Badge color="green" variant="light">
                      {new Date(latestLocation.timestamp).toLocaleString(
                        'ja-JP'
                      )}
                    </Badge>
                  )}
                </Group>
              </Group>

              {/* Latest location info */}
              {isLoadingLatest ? (
                <Text c="gray.6" mb="md">
                  読み込み中...
                </Text>
              ) : latestLocation ? (
                <Group gap="xl" mb="md">
                  <Box>
                    <Text size="xs" c="gray.6">
                      緯度
                    </Text>
                    <Text size="sm" fw={500} ff="monospace">
                      {latestLocation.latitude.toFixed(6)}
                    </Text>
                  </Box>
                  <Box>
                    <Text size="xs" c="gray.6">
                      経度
                    </Text>
                    <Text size="sm" fw={500} ff="monospace">
                      {latestLocation.longitude.toFixed(6)}
                    </Text>
                  </Box>
                  {latestLocation.accuracy && (
                    <Box>
                      <Text size="xs" c="gray.6">
                        精度
                      </Text>
                      <Text size="sm" fw={500}>
                        {latestLocation.accuracy.toFixed(1)}m
                      </Text>
                    </Box>
                  )}
                  {latestLocation.speed && (
                    <Box>
                      <Text size="xs" c="gray.6">
                        速度
                      </Text>
                      <Text size="sm" fw={500}>
                        {(latestLocation.speed * 3.6).toFixed(1)} km/h
                      </Text>
                    </Box>
                  )}
                </Group>
              ) : (
                <Text c="gray.6" mb="md">
                  位置情報がありません
                </Text>
              )}

              <LocationMap
                locations={historyData ?? []}
                latestLocation={latestLocation ?? undefined}
              />
            </Card>

            {/* History */}
            <Card shadow="sm" padding="lg" radius="md" withBorder mt="lg">
              <Group justify="space-between" mb="md">
                <Group>
                  <Text fw={500} size="lg">
                    位置履歴
                  </Text>
                  {historyData && (
                    <Badge color="blue" variant="light">
                      {historyData.length}件
                    </Badge>
                  )}
                </Group>
                <Group gap="md">
                  {historyData && historyData.length > 0 && (
                    <Text size="xs" c="blue">
                      最新:{' '}
                      {new Date(historyData[0].timestamp).toLocaleTimeString(
                        'ja-JP'
                      )}
                    </Text>
                  )}
                  <Text size="xs" c="gray.5">
                    {dataUpdatedAt > 0
                      ? `取得: ${new Date(dataUpdatedAt).toLocaleTimeString('ja-JP')}`
                      : ''}
                  </Text>
                </Group>
              </Group>
              <LocationHistory
                key={`history-${dataUpdatedAt}`}
                locations={historyData ?? []}
                isLoading={isLoadingHistory}
              />
            </Card>
          </SlideSwitch>
        )}
      </Stack>
    </Box>
  )
}
