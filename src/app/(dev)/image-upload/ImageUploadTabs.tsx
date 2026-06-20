'use client'

import { Container, Tabs, Title } from '@mantine/core'
import { IconBrandVercel, IconCloud } from '@tabler/icons-react'
import { VercelBlobUploadContent } from './VercelBlobUploadContent'
import { SupabaseImageUploadContent } from './SupabaseImageUploadContent'

export function ImageUploadTabs() {
  return (
    <Container size="lg" p="md">
      <Title order={1} mb="xl">
        画像アップロード
      </Title>

      <Tabs defaultValue="supabase">
        <Tabs.List mb="lg">
          <Tabs.Tab value="supabase" leftSection={<IconCloud size={16} />}>
            Supabase Storage
          </Tabs.Tab>
          <Tabs.Tab
            value="vercel-blob"
            leftSection={<IconBrandVercel size={16} />}
          >
            Vercel Blob
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="supabase">
          <SupabaseImageUploadContent />
        </Tabs.Panel>

        <Tabs.Panel value="vercel-blob">
          <VercelBlobUploadContent />
        </Tabs.Panel>
      </Tabs>
    </Container>
  )
}
