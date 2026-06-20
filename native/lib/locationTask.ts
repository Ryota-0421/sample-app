import * as TaskManager from 'expo-task-manager'
import type * as Location from 'expo-location'
import {
  LOCATION_TASK_NAME,
  addToLocationQueue,
  type LocationData
} from './location'

// バックグラウンドタスクのデータ型
type LocationTaskData = {
  locations: Location.LocationObject[]
}

// バックグラウンドタスクを定義（モジュールスコープで定義必須）
TaskManager.defineTask<LocationTaskData>(
  LOCATION_TASK_NAME,
  async ({ data, error }) => {
    if (error) {
      // kCLErrorDomain Code=0 は位置情報が不明な場合（シミュレーターで位置未設定など）
      // このエラーは無視しても問題ない
      if (
        error.message?.includes('kCLErrorDomain') &&
        error.message?.includes('Code=0')
      ) {
        console.log(
          'Background location: Location unknown (simulator may need location set)'
        )
        return
      }
      console.error('Background location task error:', error.message)
      return
    }

    if (data?.locations) {
      for (const loc of data.locations) {
        const locationData: LocationData = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          altitude: loc.coords.altitude,
          accuracy: loc.coords.accuracy,
          speed: loc.coords.speed,
          heading: loc.coords.heading,
          timestamp: new Date(loc.timestamp)
        }

        // キューに追加（後でサーバーに送信）
        await addToLocationQueue(locationData)

        console.log('Background location received:', {
          lat: loc.coords.latitude.toFixed(6),
          lng: loc.coords.longitude.toFixed(6),
          time: new Date(loc.timestamp).toISOString()
        })
      }
    }
  }
)
