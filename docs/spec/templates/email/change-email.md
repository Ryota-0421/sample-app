# Change Email Address（メールアドレス変更確認）

## 設定場所
Supabase Dashboard → Authentication → Email Templates → Change Email Address

## Subject（件名）
```
【{{ .SiteURL | replace "https://" "" }}】メールアドレス変更の確認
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
              <h1 style="margin: 0; font-size: 24px; color: #333;">メールアドレス変更の確認</h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 30px 40px;">
              <p style="margin: 0 0 20px; font-size: 16px; color: #555; line-height: 1.6;">
                メールアドレスの変更リクエストを受け付けました。
              </p>
              <p style="margin: 0 0 30px; font-size: 16px; color: #555; line-height: 1.6;">
                以下のボタンをクリックして、新しいメールアドレスを確認してください。
              </p>

              <!-- Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 20px 0;">
                    <a href="{{ .ConfirmationURL }}"
                       style="display: inline-block; padding: 14px 40px; background-color: #228be6; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 600; border-radius: 6px;">
                      メールアドレスを確認する
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 30px 0 0; font-size: 14px; color: #888; line-height: 1.6;">
                このリンクは24時間有効です。<br>
                心当たりがない場合は、アカウントのセキュリティをご確認ください。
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
| `{{ .ConfirmationURL }}` | 確認用URL |
| `{{ .SiteURL }}` | サイトURL |
| `{{ .Email }}` | 新しいメールアドレス |
| `{{ .Token }}` | 確認トークン |
| `{{ .TokenHash }}` | トークンハッシュ |
