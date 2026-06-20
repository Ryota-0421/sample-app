// ページネーション関連の定数
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10 as number,
  PAGE_SIZE_OPTIONS: [
    { value: '10', label: '10件' },
    { value: '20', label: '20件' },
    { value: '50', label: '50件' }
  ] as const,
  ADMIN_PAGE_SIZE_OPTIONS: [
    { value: '5', label: '5件' },
    { value: '10', label: '10件' },
    { value: '20', label: '20件' },
    { value: '50', label: '50件' }
  ] as const
}
