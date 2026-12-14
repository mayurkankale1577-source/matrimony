# Browser and mobile push notifications

## Required setup

1. Run `database/notifications.sql` once against the same MySQL database used by the app.
2. Generate a VAPID key pair with `npx web-push generate-vapid-keys`.
3. Add these values to the Vercel project (and local `.env.local` if needed):

   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`: generated public key
   - `VAPID_PUBLIC_KEY`: the same generated public key
   - `VAPID_PRIVATE_KEY`: generated private key; keep it secret
   - `VAPID_SUBJECT`: `mailto:your-support-email@example.com`

4. Redeploy after setting the environment values. Push works on the HTTPS production domain. Each signed-in device must tap **Enable notifications on this device** in the bell menu and allow the browser prompt.

## Mobile behavior

Android Chrome can receive web push after permission is granted. On iPhone/iPad, users need iOS/iPadOS 16.4 or later and must add the site to the Home Screen before enabling notifications. Browser and OS notification settings can still block delivery.

## Events

- A new registration sends an in-app and push alert to existing members.
- A successful non-demo login sends an alert to admin accounts only.
- Users can enable or disable push per device from the bell menu.
