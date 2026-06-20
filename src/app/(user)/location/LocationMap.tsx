'use client'

import { useEffect, useMemo, useRef } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  CircleMarker
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Box, Text } from '@mantine/core'
import type {
  LocationHistoryOutput,
  LocationLatestOutput
} from '~/server/router/location'

// Fix Leaflet default marker icon issue in Next.js
const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl:
    'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

const latestIcon = L.icon({
  iconUrl:
    'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

L.Marker.prototype.options.icon = defaultIcon

type Props = {
  locations: LocationHistoryOutput
  latestLocation?: LocationLatestOutput
}

export default function LocationMap({ locations, latestLocation }: Props) {
  const mapRef = useRef<L.Map | null>(null)

  // Calculate center position
  const center = useMemo(() => {
    if (latestLocation) {
      return [latestLocation.latitude, latestLocation.longitude] as [
        number,
        number
      ]
    }
    if (locations.length > 0) {
      return [locations[0].latitude, locations[0].longitude] as [number, number]
    }
    // Default to Tokyo
    return [35.6762, 139.6503] as [number, number]
  }, [latestLocation, locations])

  // Create polyline coordinates (sorted by timestamp ascending)
  const polylinePositions = useMemo(() => {
    const sorted = [...locations].sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    )
    return sorted.map(
      (loc) => [loc.latitude, loc.longitude] as [number, number]
    )
  }, [locations])

  // Fit bounds when locations change
  useEffect(() => {
    if (mapRef.current && locations.length > 0) {
      const bounds = L.latLngBounds(
        locations.map(
          (loc) => [loc.latitude, loc.longitude] as [number, number]
        )
      )
      mapRef.current.fitBounds(bounds, { padding: [50, 50] })
    }
  }, [locations])

  if (locations.length === 0 && !latestLocation) {
    return (
      <Box
        h={400}
        bg="gray.1"
        style={{
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <Text c="gray.6">位置データがありません</Text>
      </Box>
    )
  }

  return (
    <Box h={400} style={{ borderRadius: 8, overflow: 'hidden' }}>
      <MapContainer
        center={center}
        zoom={15}
        style={{ height: '100%', width: '100%' }}
        ref={mapRef}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Draw path line */}
        {polylinePositions.length > 1 && (
          <Polyline
            positions={polylinePositions}
            color="#228be6"
            weight={3}
            opacity={0.7}
          />
        )}

        {/* Latest location marker (red) */}
        {latestLocation && (
          <Marker
            position={[latestLocation.latitude, latestLocation.longitude]}
            icon={latestIcon}
          >
            <Popup>
              <Text size="sm" fw={500}>
                最新位置
              </Text>
              <Text size="xs">
                {new Date(latestLocation.timestamp).toLocaleString('ja-JP')}
              </Text>
              <Text size="xs">緯度: {latestLocation.latitude.toFixed(6)}</Text>
              <Text size="xs">経度: {latestLocation.longitude.toFixed(6)}</Text>
              {latestLocation.accuracy && (
                <Text size="xs">
                  精度: {latestLocation.accuracy.toFixed(1)}m
                </Text>
              )}
            </Popup>
          </Marker>
        )}

        {/* History markers - all points as circles */}
        {locations.map((location, index) => (
          <CircleMarker
            key={location.id}
            center={[location.latitude, location.longitude]}
            radius={index === 0 ? 8 : 5}
            fillColor={index === 0 ? '#e03131' : '#228be6'}
            color={index === 0 ? '#c92a2a' : '#1971c2'}
            weight={2}
            fillOpacity={0.8}
          >
            <Popup>
              <Text size="xs" fw={500}>
                #{index + 1} {index === 0 ? '(最新)' : ''}
              </Text>
              <Text size="xs">
                {new Date(location.timestamp).toLocaleString('ja-JP')}
              </Text>
              <Text size="xs">緯度: {location.latitude.toFixed(6)}</Text>
              <Text size="xs">経度: {location.longitude.toFixed(6)}</Text>
              {location.speed && (
                <Text size="xs">
                  速度: {(location.speed * 3.6).toFixed(1)} km/h
                </Text>
              )}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </Box>
  )
}
