<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Verification Code</title>
</head>
<body style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #0b0c10; margin: 0; padding: 0; color: #c5c6c7;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0b0c10; padding: 40px 0;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" style="background-color: #1f2833; border-radius: 12px; border: 1px solid #45f3ff; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 242, 254, 0.15);">
                    <!-- Header -->
                    <tr>
                        <td align="center" style="background-color: #0b0c10; padding: 30px 20px; border-bottom: 2px solid #45f3ff;">
                            <h1 style="color: #45f3ff; margin: 0; font-size: 28px; letter-spacing: 2px; text-transform: uppercase;">VIPER PRO</h1>
                        </td>
                    </tr>
                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px 30px; text-align: center;">
                            <h2 style="color: #ffffff; margin-top: 0; font-size: 22px;">Security Verification</h2>
                            <p style="font-size: 16px; line-height: 1.6; color: #a9b7c6; margin-bottom: 30px;">
                                Use the verification code below to confirm your request. This code is valid for 10 minutes.
                            </p>
                            <!-- Code Box -->
                            <div style="background-color: #0b0c10; border: 1px solid #45f3ff; border-radius: 8px; padding: 20px; margin: 30px 0; display: inline-block; min-width: 200px; box-shadow: inset 0 0 10px rgba(69, 243, 255, 0.2);">
                                <span style="font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: bold; letter-spacing: 6px; color: #45f3ff;">{{ $code }}</span>
                            </div>
                            <p style="font-size: 14px; color: #667788; line-height: 1.5; margin-top: 30px;">
                                If you did not request this code, please ignore this email or contact support immediately.
                            </p>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td align="center" style="background-color: #0b0c10; padding: 20px; border-top: 1px solid #1f2833; font-size: 12px; color: #667788;">
                            &copy; {{ date('Y') }} Viper Pro. All rights reserved.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
