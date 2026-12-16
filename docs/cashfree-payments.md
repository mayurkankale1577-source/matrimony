# Cashfree Payment Gateway setup

The Premium page uses Cashfree hosted checkout for the one-time ₹200 / 12-month membership. The server creates the order and independently checks its status with Cashfree before extending `users.premium_expiry`.

## Before production deployment

1. Run `database/cashfree-payments.sql` against the production MySQL database. It creates the `payment_orders` ledger used by checkout, verification, and the admin payments page.
2. In the Vercel project settings, add these server-only environment variables for Production:
   - `CASHFREE_CLIENT_ID` — Cashfree production App ID
   - `CASHFREE_CLIENT_SECRET` — Cashfree production Secret Key
   - `CASHFREE_ENVIRONMENT=production`
3. Redeploy after setting the variables. Never add the secret key to a `NEXT_PUBLIC_` variable or commit it to source control.
4. Make a small real checkout only when ready to validate production behavior. Cashfree sandbox credentials can be used locally with `CASHFREE_ENVIRONMENT=sandbox`.

If the production database migration or Cashfree credentials are missing, checkout returns an error and no Premium membership is granted. The old `/payment` URLs redirect to `/dashboard/premium`.
