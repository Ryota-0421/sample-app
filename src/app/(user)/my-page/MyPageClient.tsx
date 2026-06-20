'use client'

import { useRef, useCallback } from 'react'
import { Container, Stack, Grid, GridCol, Divider } from '@mantine/core'
import { ProfileCard } from './ProfileCard'
import { AccountSettings } from './AccountSettings'
import { AccountInfo } from './AccountInfo'
import { ProfileEditForm } from './ProfileEditForm'
import { MyPostsClient } from './MyPostsClient'
import { FadeIn } from '@/components/animation'
import type { UserFindMyUserOutput } from '~/server/router/user'
import type { PostMyListOutput } from '~/server/router/post'

type Props = {
  user: UserFindMyUserOutput | null
  postsData: PostMyListOutput
  currentPage: number
  pageSize: number
}

export function MyPageClient({
  user,
  postsData,
  currentPage,
  pageSize
}: Props) {
  const profileEditRef = useRef<HTMLDivElement>(null)

  const handleEditProfile = useCallback(() => {
    profileEditRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }, [])

  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        <FadeIn>
          <ProfileCard user={user} onEditProfile={handleEditProfile} />
        </FadeIn>

        <Divider />

        <FadeIn delay={0.1}>
          <MyPostsClient
            data={postsData}
            currentPage={currentPage}
            pageSize={pageSize}
          />
        </FadeIn>

        <Divider />

        <Grid>
          <GridCol span={{ base: 12, md: 6 }}>
            <FadeIn delay={0.2}>
              <div ref={profileEditRef}>
                <ProfileEditForm user={user} />
              </div>
            </FadeIn>
          </GridCol>

          <GridCol span={{ base: 12, md: 6 }}>
            <FadeIn delay={0.3}>
              <Stack gap="xl">
                <AccountSettings />
                <Divider />
                <AccountInfo user={user} />
              </Stack>
            </FadeIn>
          </GridCol>
        </Grid>
      </Stack>
    </Container>
  )
}
