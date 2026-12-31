# Kinetix website and client portal

Next.js app with the public site (`/`), the audit request form (`/api/audit`) and the client portal (`/login`, `/dashboard`).

```bash
npm install
npm run dev
npm test && npm run lint && npm run build
```

## Setup

1. Copy `.env.example` to `.env.local` and fill it in. Add the same values to your hosting provider.
2. In the Firebase console, under Authentication > Sign-in method, enable **Email/Password**.
3. Deploy the site, then submit the audit form once to confirm it still works.
4. Publish `firestore.rules`. It blocks all browser access, so check first that no other app depends on the current rules.

Publish the rules last. An older deployment of the audit form writes to Firestore without credentials and stops working once they are live.

## Add a client

There is no public sign-up. Each login is linked to one client.

```bash
npm run client:add -- --email owner@clinic.com --business "Bright Dental"
npm run client:add -- --email staff@clinic.com --tenant <client id>
```

The script prints a link for the client to set a password. To cut off a login, set `active: false` on its `users` document.

## Firestore data

The portal shows whatever your automation writes here using the Admin SDK. Dates must be Firestore `Timestamp` values: bookings with a text date are not shown.

**`users/{uid}`**: `tenantId`, `active`

**`tenants/{tenantId}`**: `name`, `timeZone` (such as `Asia/Manila`)

**`tenants/{tenantId}/bookings/{id}`**

| Field | Value |
|---|---|
| `customerName`, `service` | text |
| `startsAt` | Timestamp |
| `status` | `confirmed` or `cancelled` |
| `source` | `messenger`, `web` or `manual` |
| `reminderStatus` | `scheduled`, `sent` or `failed` |
| `phone` | optional text |
| `endsAt` | optional Timestamp. Missing means one hour |

`kinetix-engine` also stores `psid`, `createdAt` and `calendarSync` (`pending`, `done` or `failed`).

**`tenants/{tenantId}/closures/{id}`**: written by the portal, read by `kinetix-engine`

| Field | Value |
|---|---|
| `startsAt`, `endsAt` | Timestamp. Whole days run from midnight to midnight in the client’s time zone |
| `reason` | text, shown only in the portal |
| `createdAt`, `createdBy` | when, and the email of the login that added it |

Closing a time doesn't cancel bookings already in it. The portal lists them before saving.

**`tenants/{tenantId}/handoffs/{id}`**

| Field | Value |
|---|---|
| `customerName`, `reason`, `summary` | text |
| `createdAt` | Timestamp |
| `status` | `open` or `resolved` |
| `conversationUrl` | optional `https://` link to the chat |
| `psid` | the customer’s Messenger id. The bot stays quiet for them while any of their handoffs is `open` |
| `repliedAt` | optional Timestamp of the team’s last reply in Messenger. Without it, the customer is shown as waiting |

The portal sets `resolvedAt` and `resolvedBy`. Leave them out when creating a handoff.

**`tenants/{tenantId}/settings/automation`**: written by the portal, read by `kinetix-engine`

| Field | Value |
|---|---|
| `system` | `running` or `stopped`. Missing or anything else means stopped |
| `autoReply` | `true` or `false`. Missing means `true`; anything else means `false` |
| `systemChangedAt`, `autoReplyChangedAt` | Timestamp. Moves only when the switch really changes |
| `systemChangedBy`, `autoReplyChangedBy` | email of the login that changed it |

`system` outranks `autoReply`. If this document can't be read, the engine must not reply.

**`tenants/{tenantId}/settings/status`**: written by `kinetix-engine`, read by the portal

| Field | Value |
|---|---|
| `connected` | `true` while the Messenger Page connection works |
| `lastMessageAt` | Timestamp of the last customer message received |
| `aiPausedOn` | Date (`YYYY-MM-DD`, Philippine time) on which the client’s daily AI limit was reached. Replies are paused while it is today |

## How access works

- Firebase checks the password in the browser, then the server exchanges the result for an HttpOnly cookie that lasts 5 days.
- `src/proxy.ts` redirects visitors with no cookie. `requireSession()` does the real check in every page and action.
- `src/lib/data.ts` takes the client id only from the verified session, never from a URL or form.
- Signing out ends that user's sessions on every device.
