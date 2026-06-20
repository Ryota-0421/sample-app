import { Box } from '@mantine/core'
import { Header } from './Header'

type HeaderContainerProps = {
  isAuthenticated: boolean
}

export function HeaderContainer({ isAuthenticated }: HeaderContainerProps) {
  return (
    <Box
      h={60}
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: '#fff',
        borderBottom: '1px solid #e0e0e0',
        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)'
      }}
    >
      <Header isAuthenticated={isAuthenticated} />
    </Box>
  )
}
