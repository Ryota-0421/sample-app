# Reset Password（パスワードリセット）

## 設定場所
Supabase Dashboard → Authentication → Email Templates → Reset Password

## Subject（件名）
```
【{{ .SiteURL | replace "https://" "" }}】パスワードリセット
```

## HTML Template

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 20px; text-align: center; border-bottom: 1px solid #eee;">
              <h1 style="margin: 0; font-size: 24px; color: #333;">パスワードリセット</h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 30px 40px;">
              <p style="margin: 0 0 20px; font-size: 16px; color: #555; line-height: 1.6;">
                パスワードリセットのリクエストを受け付けました。
              </p>
              <p style="margin: 0 0 30px; font-size: 16px; color: #555; line-height: 1.6;">
                以下のボタンをクリックして、新しいパスワードを設定してください。
              </p>

              <!-- Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 20px 0;">
                    <a href="{{ .ConfirmationURL }}"
                       style="display: inline-block; padding: 14px 40px; background-color: #228be6; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 600; border-radius: 6px;">
                      パスワードをリセットする
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <div style="margin: 30px 0; padding: 15px; background-color: #fff3e0; border-left: 4px solid #ff9800; border-radius: 4px;">
                <p style="margin: 0; font-size: 14px; color: #e65100; line-height: 1.6;">
                  <strong>セキュリティに関する注意</strong><br>
                  このリクエストに心当たりがない場合は、アカウントへの不正アクセスの可能性があります。
                  パスワードを変更し、アカウントのセキュリティをご確認ください。
                </p>
              </div>

              <p style="margin: 0; font-size: 14px; color: #888; line-height: 1.6;">
                このリンクは1時間有効です。
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 40px; background-color: #fafafa; border-top: 1px solid #eee; border-radius: 0 0 8px 8px;">
              <p style="margin: 0; font-size: 12px; color: #999; text-align: center;">
                &copy; {{ .SiteURL | replace "https://" "" }}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

## 利用可能な変数

| 変数 | 説明 |
|------|------|
| `{{ .ConfirmationURL }}` | パスワードリセット用URL |
| `{{ .SiteURL }}` | サイトURL |
| `{{ .Email }}` | ユーザーのメールアドレス |
| `{{ .Token }}` | リセットトークン |
| `{{ .TokenHash }}` | トークンハッシュ |

## 注意事項

- パスワードリセットのリダイレクト先は、Supabase Dashboard → Authentication → URL Configuration → Redirect URLs で設定
- 例: `https://yourdomain.com/auth/reset-password`
