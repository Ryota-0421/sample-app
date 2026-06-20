import { Box, Paper } from '@mantine/core'
import type { ReactNode } from 'react'

const shellBoxStyle = {
  minHeight: 'calc(100vh - 60px)',
  backgroundColor: '#f5f5f5',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '2rem'
} as const

const paperStyle = {
  width: '100%',
  maxWidth: 500,
  backgroundColor: '#fff'
} as const

type AuthFormShellProps = {
  children: ReactNode
}

export function AuthFormShell({ children }: AuthFormShellProps) {
  return (
    <Box style={shellBoxStyle}>
      <Paper shadow="md" p="xl" radius="md" withBorder style={paperStyle}>
        {children}
      </Paper>
    </Box>
  )
}
