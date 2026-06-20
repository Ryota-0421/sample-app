// UI関連の定数
export const UI_CONSTANTS = {
  // テーブルのカラム幅
  TABLE_COLUMN_WIDTH: {
    TITLE: '30%',
    CONTENT: '20%',
    AUTHOR: '20%',
    STATUS: '10%',
    CREATED_AT: '15%',
    UPDATED_AT: '15%',
    ACTIONS: '15%'
  },
  // 入力フィールドの幅
  INPUT_WIDTH: {
    SEARCH: 300,
    SELECT_SMALL: 100,
    SEARCH_ADMIN: 400
  },
  // アイコンサイズ
  ICON_SIZE: {
    SMALL: 12,
    MEDIUM: 14,
    DEFAULT: 16
  }
} as const
