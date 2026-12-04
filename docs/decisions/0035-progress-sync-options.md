# 0035. Progress sync between the PC and the phone: options

Date: 2026-12-04

## Status

Proposed

Written by Claude during the unattended Phase 13 run. **For the learner to decide:** pick one option from "Alternatives" (or keep the default, option 1). Nothing here is built beyond option 1; any other choice becomes its own phase.

## Context

Progress lives in IndexedDB, which is per origin (ADR 0003). The learner studies on two origins: `http://localhost:5173` or `:4173` on the Windows PC, and the protected Vercel deployment on the phone (ADR 0004, ADR 0005). Each origin has its own database, so progress made on one does not appear on the other.

Three constraints shape the answer:

- **No server of our own.** ADR 0001 chose a static single-page app with no API routes, no database and no hosted secrets. A sync service would be the first server the project runs.
- **No accounts handled for the learner.** The learner logs in to outside services themselves, and the project never handles a password (brief section 16).
- **Free and private.** Progress, notes and confusion notes stay with the learner. Nothing is uploaded today (PROG-01).

The phone adds one more fact. On iPhone, WebKit deletes all script-writable storage (IndexedDB included) of a site after seven days of Safari use without interaction with that site. A web app added to the Home Screen is not part of Safari and keeps its own counter of days of use, so its data is not expected to be deleted ([WebKit, "Full Third-Party Cookie Blocking and More", 2020-03-24](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). WebKit also grants `navigator.storage.persist()` on heuristics such as running as a Home Screen web app ([WebKit, "Updates to Storage Policy", 2023](https://webkit.org/blog/14403/updates-to-storage-policy/)). Phase 13 therefore ships the manifest (PH-04), keeps asking for persistence once (Phase 6, `src/progress/store.ts`) and says on `/progress` that installing to the Home Screen keeps progress on iPhone.

## Decision

Proposed: keep option 1 (the manual file), shipped in Phase 13, as the default, and take option 4 next when the companion service exists. The learner decides; see "Recommendation" below.

### What Phase 13 ships (option 1)

Export and import, one tap each (PH-05):

1. On the PC, **Export progress** on `/progress` downloads `the-next-klopp-progress-YYYY-MM-DD.json` (one tap).
2. The file reaches the phone by any route the learner already has (see option 1 below).
3. On the phone, **Import progress…** picks the file (one tap plus the file). When the phone holds no progress yet, it is applied at once; when it holds progress, the confirmation dialog asks first, because the import replaces what is stored (WCAG 3.3.4).

`/progress` shows when the last export was made and, 14 days after it, one calm line that a fresh backup keeps progress safe. There is no badge, count or modal about backups.

## Alternatives

| # | Option | Accounts and cost | Fits ADR 0001 | Effort | Main risk |
|---|---|---|---|---|---|
| 1 | **Manual file** (shipped): export on one device, move the file, import on the other | None new; the file moves by email to self, OneDrive or Google Drive, a USB cable, or Taildrop | Yes | Done | The learner forgets to move it; the last import wins, so two devices used on the same day can overwrite each other |
| 2 | **Hosted backend** (Supabase, Firebase, a Vercel Marketplace database, Cloudflare D1) | An account for the learner, keys in the deployment, and paid tiers past the free limits | No: the first server and the first stored secret | High: auth, schema, conflict rules, a privacy review | Progress and notes leave the learner's devices; a free tier can change |
| 3 | **PC-served file over the LAN** via the companion service (a later phase): the PC serves the latest export, the phone fetches it | None | Partly: a local service on the learner's PC, nothing hosted | Medium | The phone app runs on `https`; fetching a plain `http://192.168.x.x` address is mixed content and is blocked, so this only works with a trusted certificate (option 4) |
| 4 | **Tailscale-served file** via the companion service: the PC runs `tailscale serve`, which gives an `https://<pc>.<tailnet>.ts.net` address with a valid certificate inside the learner's private tailnet ([Tailscale Serve](https://tailscale.com/kb/1312/serve)) | A Tailscale account the learner creates and logs in to; the Personal plan is free for non-commercial use ([pricing](https://tailscale.com/pricing)) | Yes: nothing hosted by the project; the app's CSP `connect-src` gains one tailnet origin | Medium: an endpoint in the companion, a "Pull from my PC" button, CORS for the Vercel origin | Needs the PC on and Tailscale running on both devices |
| 5 | **QR transfer** on screen: the PC shows the export as a sequence of QR codes, the phone camera reads them | None | Yes | Medium to high: the file grows with review logs; iOS Safari has no `BarcodeDetector`, so a decoder library is needed | Slow and fiddly for a large file |
| 6 | **Peer-to-peer WebRTC** with pairing by QR code | None, but WebRTC needs a STUN server on the internet and a way to exchange the offer | Partly | High | Fragile across networks; no gain over option 4 |

Sources were read on 2026-12-04.

### Recommendation

Keep option 1 as the default: it works today, costs nothing and keeps everything on the learner's devices. When the companion service exists, option 4 is the best next step: a one-tap "Pull from my PC" on the phone, with no hosted database and no project-held secret. Option 2 is not recommended: it contradicts ADR 0001 and moves private notes off the learner's devices for a convenience that option 4 gives without that cost.

Whatever is chosen, sync stays **whole-file, last write wins, behind the confirmation dialog** until there is a real need to merge two devices' progress; a merge needs its own design (per-row timestamps, a union of review logs).

## Consequences

Reversibility: reversible. Option 1 changes no stored data format; any later option adds a transport for the same export file.


- Option 1 needs no further work. The `/progress` lines and the import flow are covered by `tests/walker/backup.spec.ts` and `src/routes/progress/BackupSection.test.tsx`.
- Choosing option 4 adds a requirement to the companion phases (an export endpoint, CORS for the deployment origin, a CSP `connect-src` entry) and its own decision record.
- Choosing option 2 supersedes ADR 0001 in part and needs a privacy note and a threat model before any code.
