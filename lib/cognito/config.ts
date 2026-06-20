import type { ResourcesConfig } from 'aws-amplify'
import {
  NEXT_PUBLIC_COGNITO_CLIENT_ID,
  NEXT_PUBLIC_COGNITO_USER_POOL_ID
} from '~/util/env'

export const amplifyConfig: ResourcesConfig = {
  Auth: {
    Cognito: {
      userPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      userPoolClientId: NEXT_PUBLIC_COGNITO_CLIENT_ID,
      signUpVerificationMethod: 'code',
      loginWith: {
        email: true
      },
      passwordFormat: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireNumbers: true,
        requireSpecialCharacters: false
      }
    }
  }
}

// Cognito が設定されているかどうかを判定
export const isCognitoConfigured =
  !!NEXT_PUBLIC_COGNITO_USER_POOL_ID && !!NEXT_PUBLIC_COGNITO_CLIENT_ID
