# Sability Branded Supabase Email Templates

Paste each template below into **Supabase Dashboard -> Authentication -> Email Templates**.

All templates use email-safe table layouts, inline CSS, and Sability's warm paper palette (`#F6F3EE` background, `#FFFFFF` card, `#141413` ink, `#FF6A2B` primary pill button).

> **Tip:** Make sure your Custom SMTP is enabled with Sender name `Sability` and Sender email `noreply@sabilityemail.wattbaze.com`.

---

## 1. Confirm signup

- **Subject:** `Confirm your Sability account`
- **Template:** Paste into **Confirm signup**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Confirm your Sability account</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F6F3EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141413;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F6F3EE;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:480px;background-color:#FFFFFF;border-radius:24px;border:1px solid #EAE5DC;overflow:hidden;">
            <tr>
              <td style="padding:32px 32px 12px 32px;text-align:center;">
                <span style="font-size:26px;font-weight:800;letter-spacing:-0.04em;color:#141413;">Sability</span>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0 32px;text-align:center;">
                <h1 style="margin:0;font-size:22px;font-weight:800;letter-spacing:-0.02em;line-height:1.25;color:#141413;">
                  Confirm your email to start studying
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 32px 24px 32px;text-align:center;font-size:14px;line-height:1.6;color:#5A564E;">
                Welcome to Sability! Tap the button below to verify your email address and unlock your courses, streaks, and past-question practice.
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:0 32px 28px 32px;">
                <a href="{{ .ConfirmationURL }}" style="display:inline-block;background-color:#FF6A2B;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:14px 30px;border-radius:999px;">
                  Confirm my email
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px 28px 32px;border-top:1px solid #F0ECE4;font-size:12px;line-height:1.55;color:#7A746A;text-align:center;">
                If the button does not work, copy and paste this link into your browser:<br />
                <a href="{{ .ConfirmationURL }}" style="color:#FF6A2B;word-break:break-all;text-decoration:underline;">{{ .ConfirmationURL }}</a>
                <p style="margin:14px 0 0 0;font-size:11px;color:#9A9488;">
                  Didn't sign up for Sability? You can safely ignore this email.
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:18px 0 0 0;font-size:11px;color:#9A9488;text-align:center;">
            Sability · Learn smarter, remember deeper.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
```

---

## 2. Magic Link

- **Subject:** `Your Sability sign-in link`
- **Template:** Paste into **Magic Link**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Your Sability sign-in link</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F6F3EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141413;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F6F3EE;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:480px;background-color:#FFFFFF;border-radius:24px;border:1px solid #EAE5DC;overflow:hidden;">
            <tr>
              <td style="padding:32px 32px 12px 32px;text-align:center;">
                <span style="font-size:26px;font-weight:800;letter-spacing:-0.04em;color:#141413;">Sability</span>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0 32px;text-align:center;">
                <h1 style="margin:0;font-size:22px;font-weight:800;letter-spacing:-0.02em;line-height:1.25;color:#141413;">
                  Sign in to Sability
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 32px 24px 32px;text-align:center;font-size:14px;line-height:1.6;color:#5A564E;">
                Here is your one-time sign-in link. Tap the button below to jump straight back into your study dashboard.
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:0 32px 28px 32px;">
                <a href="{{ .ConfirmationURL }}" style="display:inline-block;background-color:#FF6A2B;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:14px 30px;border-radius:999px;">
                  Sign in now
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px 28px 32px;border-top:1px solid #F0ECE4;font-size:12px;line-height:1.55;color:#7A746A;text-align:center;">
                For your security, this link works once and expires shortly. If the button does not work, copy this link into your browser:<br />
                <a href="{{ .ConfirmationURL }}" style="color:#FF6A2B;word-break:break-all;text-decoration:underline;">{{ .ConfirmationURL }}</a>
                <p style="margin:14px 0 0 0;font-size:11px;color:#9A9488;">
                  Didn't request this link? You can safely ignore this email.
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:18px 0 0 0;font-size:11px;color:#9A9488;text-align:center;">
            Sability · Learn smarter, remember deeper.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
```

---

## 3. Reset Password

- **Subject:** `Reset your Sability password`
- **Template:** Paste into **Reset Password**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Reset your Sability password</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F6F3EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141413;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F6F3EE;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:480px;background-color:#FFFFFF;border-radius:24px;border:1px solid #EAE5DC;overflow:hidden;">
            <tr>
              <td style="padding:32px 32px 12px 32px;text-align:center;">
                <span style="font-size:26px;font-weight:800;letter-spacing:-0.04em;color:#141413;">Sability</span>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0 32px;text-align:center;">
                <h1 style="margin:0;font-size:22px;font-weight:800;letter-spacing:-0.02em;line-height:1.25;color:#141413;">
                  Reset your password
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 32px 24px 32px;text-align:center;font-size:14px;line-height:1.6;color:#5A564E;">
                We got a request to reset the password for your Sability account. Tap the button below to choose a new password.
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:0 32px 28px 32px;">
                <a href="{{ .ConfirmationURL }}" style="display:inline-block;background-color:#FF6A2B;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:14px 30px;border-radius:999px;">
                  Reset password
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px 28px 32px;border-top:1px solid #F0ECE4;font-size:12px;line-height:1.55;color:#7A746A;text-align:center;">
                If the button does not work, copy and paste this link into your browser:<br />
                <a href="{{ .ConfirmationURL }}" style="color:#FF6A2B;word-break:break-all;text-decoration:underline;">{{ .ConfirmationURL }}</a>
                <p style="margin:14px 0 0 0;font-size:11px;color:#9A9488;">
                  Didn't ask to reset your password? Nothing has changed and you can ignore this email.
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:18px 0 0 0;font-size:11px;color:#9A9488;text-align:center;">
            Sability · Learn smarter, remember deeper.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
```
