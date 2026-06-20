import { useRef, useEffect } from 'react'
import { StyleSheet } from 'react-native'
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps'
import { Card, Text, YStack } from 'tamagui'
import type { LocationData } from '@/lib/location'

type Props = {
  location: LocationData | null
  isTracking: boolean
}

export function LocationMap({ location, isTracking }: Props) {
  const mapRef = useRef<MapView>(null)

  // 位置が更新されたらマップを移動
  useEffect(() => {
    if (location && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005
        },
        500
      )
    }
  }, [location])

  if (!location) {
    return (
      <Card padding="$4" bordered backgroundColor="$background">
        <YStack alignItems="center" justifyContent="center" height={200}>
          <Text color="$gray10">位置情報を取得してマップを表示</Text>
        </YStack>
      </Card>
    )
  }

  return (
    <Card bordered backgroundColor="$background" overflow="hidden">
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005
        }}
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        <Marker
          coordinate={{
            latitude: location.latitude,
            longitude: location.longitude
          }}
          title="現在位置"
          description={`精度: ${location.accuracy?.toFixed(0) ?? '不明'}m`}
          pinColor={isTracking ? '#22c55e' : '#3b82f6'}
        />
      </MapView>
      {isTracking && (
        <YStack
          position="absolute"
          top={8}
          right={8}
          backgroundColor="$green9"
          paddingHorizontal="$2"
          paddingVertical="$1"
          borderRadius="$2"
        >
          <Text fontSize="$3" color="white" fontWeight="600">
            追跡中
          </Text>
        </YStack>
      )}
    </Card>
  )
}

const styles = StyleSheet.create({
  map: {
    width: '100%',
    height: 250
  }
})
