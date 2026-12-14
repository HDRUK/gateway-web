# Login help link (GAT-9973)

The sign-in modal (`src/modules/ProvidersDialog/ProvidersDialog.tsx`) ends with "Having trouble signing in? Contact us", linking to the Jira service desk so people who cannot sign in have a route to help.

## Behaviour

- Shown whenever the institution (OpenAthens) picker is not open.
- Shown when sign-in is unavailable (`isLoginDisabled`, or every provider switched off), because that is when people most need it.
- Opens in a new tab: the shared `Link` component does this for any absolute `http` URL.

## Where things live

| What | Where |
| --- | --- |
| URL | `CUSTOMER_PORTAL_REPORT_BUG_URL` in `src/config/hrefs.ts` (the "Get Help / Report an Issue" portal request type, also used by `SupportPopOut`). Built from `NEXT_PUBLIC_SERVICE_DESK_URL`. |
| Copy | `modules.dialogs.ProvidersDialog.loginHelp` in `src/config/messages/en.json`; the `<link>` tag marks the linked words. |
| Tests | `src/modules/ProvidersDialog/ProvidersDialog.test.tsx` |

## Testing note

The dialog renders closed (`aria-hidden`) in tests, so `getByRole("link", { name })` cannot match: accessible names ignore hidden text even with `hidden: true`. Query the link text and check `closest("a")` instead.
