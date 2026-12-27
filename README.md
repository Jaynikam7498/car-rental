# Setup from an Android phone (Chrome)
1. supabase.com: create a project (region Mumbai). SQL Editor: paste all of setup.sql, Run.
2. Authentication > Users: add yourself (email + strong password). Turn OFF "Allow new users to sign up".
3. SQL Editor: insert into admins select id from auth.users where email='YOUR_EMAIL';
4. config.js is already filled in; no editing needed.
5. app.netlify.com/drop: upload the zip. Your live link appears. Sign in to Netlify to keep it.
6. Supabase > Authentication > URL Configuration: set Site URL and redirect URL to https://YOUR-SITE/admin.html
7. Open /admin.html: add cars and rates, upload the PhonePe QR, enter your UPI ID, write your cancellation policy.
8. Test one booking end to end before sharing the link.

Daily use: open /admin.html, check money in PhonePe, tap verify, set Confirmed, tap WhatsApp customer and press send.
Customer data is removed daily after the retention period; uploaded files are removed when you next open the dashboard.
Take regular CSV backups.
