import { createTheme } from '@mantine/core'

// カスタムスペーシング型定義（2xl, 3xl, 4xl, 5xlを追加）
export type CustomSpacing =
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | '5xl'

// カスタムフォントサイズ型定義（xs~5xl）
export type CustomFontSize =
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | '5xl'

// Mantineのカスタムテーマ設定
// 詳細: https://mantine.dev/theming/theme-object/
export const theme = createTheme({
  // スペーシング（2xl, 3xlを追加）
  // デフォルト: xs: 10px, sm: 12px, md: 16px, lg: 20px, xl: 32px
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    '2xl': '48px',
    '3xl': '64px',
    '4xl': '80px',
    '5xl': '96px'
  },

  // フォントサイズ（xs~5xl）
  fontSizes: {
    xs: '12px',
    sm: '14px',
    md: '16px',
    lg: '20px',
    xl: '24px',
    '2xl': '32px',
    '3xl': '40px',
    '4xl': '48px',
    '5xl': '64px'
  },
  // プライマリカラー
  // primaryColor: 'blue',

  // デフォルトの角丸
  // defaultRadius: 'md',

  // フォント設定
  // fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
  // headings: {
  //   fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
  //   fontWeight: '600',
  // },

  // カスタムカラー
  // colors: {
  //   brand: [
  //     '#e6f7ff',
  //     '#bae7ff',
  //     '#91d5ff',
  //     '#69c0ff',
  //     '#40a9ff',
  //     '#1890ff',
  //     '#096dd9',
  //     '#0050b3',
  //     '#003a8c',
  //     '#002766',
  //   ],
  // },

  // コンポーネントのデフォルト設定
  components: {
    Checkbox: {
      defaultProps: {
        // size: 'md'
      },
      // チェックボックスはデフォルトでマウスオーバーがないため追加
      styles: {
        input: {
          cursor: 'pointer'
        },
        label: {
          cursor: 'pointer'
        }
      }
    }
    //   Button: {
    //     defaultProps: {
    //       size: 'md',
    //       variant: 'filled',
    //     },
    //   },
    //   Card: {
    //     defaultProps: {
    //       shadow: 'sm',
    //       withBorder: true,
    //     },
    //   },
  }
})
