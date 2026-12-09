# ABPI cohorts and biobanks directory

A search page at `/abpi-biobanks` listing the UK cohorts and biobanks that RAND Europe mapped for the ABPI.

- **Route:** `src/app/[locale]/(logged-out)/abpi-biobanks/page.tsx`
- **Component:** `.../abpi-biobanks/components/AbpiBiobanks/AbpiBiobanks.tsx`
- **Copy:** `src/config/messages/en.json`, under `pages.abpiBiobanks`

## Feature flag

The page returns a 404 unless `isAbpiBiobanksEnabled()` (the `RenderSchemaABPI` flag) is on. The survey data is embargoed until 2027-01-11.

## Landing copy

Under the page title there are two `h2` sections. Each paragraph is its own message key, so the copy can be edited without touching the component:

| Section | Keys |
| --- | --- |
| Introduction | `intro.heading`, `intro.purpose`, `intro.report` |
| About this directory | `about.heading`, `about.scope`, `about.limitations` |

The RAND Europe credit is part of `intro.purpose`. There is no separate credit line.

## Logo

The ABPI logo (`public/images/logos/abpi.png`, 1010×610, full-colour on a transparent background) sits to the right of the copy. On screens narrower than `md` it moves above the copy. It is shown at 200px wide (140px on small screens), and its height follows from the image's ratio. It sits directly on the page background, with no tile behind it. The alt text is `logoAlt`.

`intro.report` ends with "Read the report here." as plain text. When the report is published, turn it into a link with `t.rich`.

## Dataset page

An ABPI entry's dataset page (`/dataset/{id}`, GWDM page) uses `src/templates/metadata/view/overrides/ABPI/default/index.mdx`. That template sets `meta.libraryOnly: true`, so the page has no access request or enquiry buttons, no stats tiles and no mind map, but keeps "Add to library".

The flag is on the template, not only on the record, because entries ingested from the ABPI spreadsheet may not carry `required.recordType: "cohortBiobank"`. See the "Cohorts and biobanks" section of `src/templates/metadata/view/README.md`.
