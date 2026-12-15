# Message encryption at rest

New messages are encrypted with AES-256-GCM before they are written to the `messages` table. The message row contains an `enc:v1:` ciphertext envelope. Existing rows without that prefix remain unchanged and are displayed as before.

This is encryption at rest, not end-to-end encryption. The Next.js server needs `MESSAGE_ENCRYPTION_KEY` to decrypt messages for the participants, so server operators with access to the application and key can read them. HTTPS protects messages in transit on the deployed site.

## Configure the key

Before enabling the feature, run `database/message-encryption.sql` against the `matrimony` database. It widens the message column to fit ciphertext and preserves existing values.

Generate a fresh key in PowerShell from the project directory:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Add the generated value to the ignored `.env.local` file:

```env
MESSAGE_ENCRYPTION_KEY=PASTE_THE_GENERATED_VALUE_HERE
```

Restart `npm run dev`. In Vercel, add the same variable to the environment that uses the same messages database, then redeploy. If Local and Production use different databases, each may use a separate key.

Keep a secure backup of the key. Losing it makes newly encrypted messages unreadable. Do not commit the key or rotate it without first decrypting and re-encrypting the messages with a planned key migration. Sending fails closed when the key is missing or invalid; messages are never silently stored in plaintext.
