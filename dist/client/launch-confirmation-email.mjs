const headerImageUrl = "https://www.kallmobile.com/kall-email-header-v1.png";

export function launchConfirmationEmail(link) {
    const title = "Confirm your email";
    const description = "Confirm to get launch updates from Kall.";
    const expiry = "The link expires in 24 hours. If you didn’t request this email, you can ignore it.";

    return {
        subject: "Confirm your email for Kall",
        text: `${title}\n\n${description}\n\n${link.href}\n\n${expiry}`,
        html: `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} | Kall</title>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;700;800&amp;display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;color:#122a28;font-family:'DM Sans',Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr><td align="center" style="padding:12px 16px 16px;">
            <!--[if mso]><table role="presentation" align="center" width="520" cellspacing="0" cellpadding="0"><tr><td><![endif]-->
            <table role="presentation" align="center" width="100%" cellspacing="0" cellpadding="0" bgcolor="#faf9f5" style="width:100%;max-width:520px;margin:0 auto;background-color:#faf9f5;border:1px solid #e7e4dc;border-radius:18px;">
                <tr><td align="center" style="padding:32px 24px 40px;">
                    <table role="presentation" align="center" width="100%" cellspacing="0" cellpadding="0" style="width:100%;max-width:420px;margin:0 auto;">
                        <tr><td align="center" style="padding-bottom:20px;text-align:center;">
                            <img src="${headerImageUrl}" width="72" height="77" alt="Kall" style="display:block;margin:0 auto;border:0;color:#122a28;font-size:24px;font-weight:800;">
                        </td></tr>
                        <tr><td align="center" style="padding-bottom:12px;text-align:center;">
                            <h1 style="margin:0;color:#122a28;font-size:32px;line-height:1.13;font-weight:800;letter-spacing:-0.055em;">${title}</h1>
                        </td></tr>
                        <tr><td align="center" style="padding-bottom:24px;text-align:center;">
                            <p style="margin:0;color:#51645f;font-size:16px;line-height:1.55;">${description}</p>
                        </td></tr>
                        <tr><td align="center">
                            <table role="presentation" align="center" cellspacing="0" cellpadding="0" style="margin:0 auto;">
                                <tr><td align="center" bgcolor="#191a17" style="background-color:#191a17;border-radius:28px;mso-padding-alt:14px 24px;">
                                    <a href="${link.href}" style="display:inline-block;padding:14px 24px;color:#ffffff;font-size:16px;line-height:22px;font-weight:700;text-decoration:none;border-radius:28px;mso-padding-alt:0;">Confirm email</a>
                                </td></tr>
                            </table>
                        </td></tr>
                        <tr><td align="center" style="padding-top:24px;text-align:center;">
                            <table role="presentation" align="center" width="100%" cellspacing="0" cellpadding="0" style="max-width:340px;margin:0 auto;">
                                <tr><td align="center" style="text-align:center;">
                                    <p align="center" style="margin:0;text-align:center;color:#51645f;font-size:14px;line-height:1.55;">${expiry}</p>
                                </td></tr>
                            </table>
                        </td></tr>
                    </table>
                </td></tr>
            </table>
            <!--[if mso]></td></tr></table><![endif]-->
        </td></tr>
    </table>
</body>
</html>`,
    };
}
