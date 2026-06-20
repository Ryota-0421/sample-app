'use client'

import { useEffect } from 'react'
import * as Sentry from '@sentry/nextjs'
import { isProd } from '~/util/env'

type GlobalErrorProps = {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalErrorPage({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    Sentry.captureException(error)
    console.error('Global Error:', error)
  }, [error])

  return (
    <html lang="ja">
      <body>
        <div style={{ textAlign: 'center', padding: '40px 24px' }}>
          <h2 style={{ fontSize: '2rem', marginBottom: '16px' }}>
            エラーが発生しました！
          </h2>
          <p style={{ marginBottom: '24px' }}>
            予期しないエラーが発生しました。もう一度お試しください。
          </p>

          {!isProd && (
            <div
              style={{
                margin: '24px auto',
                maxWidth: '800px',
                textAlign: 'left',
                backgroundColor: '#f5f5f5',
                padding: '16px',
                borderRadius: '8px',
                border: '1px solid #ddd'
              }}
            >
              <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>
                エラー詳細（開発環境のみ）
              </h3>
              <p style={{ marginBottom: '8px' }}>
                <strong>Message:</strong> {error.message}
              </p>
              {error.digest && (
                <p style={{ marginBottom: '8px' }}>
                  <strong>Digest:</strong> {error.digest}
                </p>
              )}
              {error.stack && (
                <details style={{ marginTop: '8px' }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>
                    Stack Trace
                  </summary>
                  <pre
                    style={{
                      marginTop: '8px',
                      padding: '12px',
                      backgroundColor: '#fff',
                      border: '1px solid #ccc',
                      borderRadius: '4px',
                      overflow: 'auto',
                      fontSize: '0.85rem',
                      whiteSpace: 'pre-wrap'
                    }}
                  >
                    {error.stack}
                  </pre>
                </details>
              )}
            </div>
          )}

          <button
            onClick={() => reset()}
            style={{
              padding: '10px 20px',
              backgroundColor: '#2CB8D1',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            もう一度試す
          </button>
        </div>
      </body>
    </html>
  )
}
