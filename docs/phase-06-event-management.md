# Phase 6 · Event management and participants

The event management screen now covers the final core module: live registration totals, per-category capacity, participant details, search and filters, and CSV export. The landing-page builder also gained the theme controls that were planned for Module 4.

## Screens

Open **My Events → an event → Participants**.

- The summary shows total registrations, active seats remaining and the event-wide registration limit.
- A progress row shows sold, total and remaining seats for each ticket category.
- The participant list shows name, email, phone, ticket category and registration time.
- Search matches name, email or phone. The ticket filter uses the category id. The two date inputs filter `createdAt`.
- Selecting a participant expands their registration ID, email status, fixed details and every custom answer captured in the field snapshot.
- **Export CSV** downloads the filtered set with readable field labels. Values containing commas, quotes or newlines are quoted and doubled correctly, and the file starts with a UTF-8 BOM for Excel.

## API

All three endpoints are protected, organization-scoped and loaded through `loadOwnedEvent`, so a foreign event id returns `404`.

| Method and path | Result |
| --- | --- |
| `GET /api/events/:id/stats` | Total registrations, total active seats, seats remaining, limit, registration state and per-category counts. |
| `GET /api/events/:id/participants` | Paginated participants. Query: `search`, `ticketCategoryId`, `from`, `to`, `page`, `limit`. |
| `GET /api/events/:id/participants/export` | CSV of the same filters without pagination. |

## Theme controls

`GET /api/events/:id/page` now includes `theme`; `PUT` accepts an optional `theme` object alongside `pageContent` and `sections`.

```json
{
  "template": "classic",
  "primaryColor": "#B45309",
  "fontFamily": "Inter",
  "pageMode": "light",
  "buttonStyle": "rounded"
}
```

The builder validates the colour, font, page mode and button style, shows the result in the live preview and saves it with the rest of the page. The public page already used the stored theme, so no separate publish step is needed.

## Checks

1. Register a participant on a published event.
2. Open Participants and confirm the total, category count and seats remaining increase.
3. Search by a partial email or phone number.
4. Filter by ticket category and by registered-from/to dates.
5. Expand a participant and confirm every custom answer is present.
6. Export CSV and open it in Excel or a text editor.
7. Sign in as a second organization and request the first event’s stats, participants or CSV; all three return `404`.
8. In Landing Page → Theme, change the colour and font, save, then open the public page.

The automated coverage is in `server/test/participants.test.js`.
