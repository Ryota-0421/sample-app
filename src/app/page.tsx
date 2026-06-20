import { HeaderContainer } from '@/components/HeaderContainer'
import { checkAuth } from '@/serverActions/auth'
import { Box, Container, Stack } from '@mantine/core'
import { HeroSection } from './HeroSection'
import { FeaturesSection } from './FeaturesSection'

export default async function Home() {
  const { isAuthenticated } = await checkAuth()

  return (
    <Box>
      <HeaderContainer isAuthenticated={isAuthenticated} />
      <Container size="lg">
        <Stack gap="xl" py={60}>
          {/* ヒーローセクション */}
          <HeroSection isAuthenticated={isAuthenticated} />

          {/* 特徴セクション */}
          <FeaturesSection />
        </Stack>
      </Container>
    </Box>
  )
}
