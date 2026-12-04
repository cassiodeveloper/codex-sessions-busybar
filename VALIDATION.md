# Validation — 0.1.0

## Display refresh — December 4, 2026

- Installed the terminal layout on the physical BUSY Bar. Native front/back captures showed the working state, selected session and project metadata from the running companion.
- Added firmware-native project marquee, terminal status colors, session position, state explanation and active/waiting totals. No animation timer or extra network polling was added.
- Display requests update only changed elements, preserving native scrolling while age information changes. Existing bundled lifecycle checks remain part of validation.
- TypeScript and bundled build passed; 17 tests passed, including a regression check that activity-age updates do not resend the scrolling project element.

## Observed hardware/client integration

- Windows, Node.js 24.13.0; installed Codex CLI 0.173.0-alpha.4.1 bundled with desktop 26.1123.12889.0. The installed `hooks` feature reported enabled.
- The owner reviewed and trusted the observer hooks through the supported Codex flow.
- Real desktop activity reached the local collector after activation. Accepted event counts increased during normal tools/model activity; normalized session state reached the authenticated display API.
- BUSY Bar firmware 1.5.1 / API 27.16.0: official CLI build and installation succeeded; app settings were configured privately and the installed app was launched.
- Actual device framebuffer capture showed WORKING and the project/session selector. Native screenshots are 72x16 front and 160x80 back; no emulator or fabricated session was used for those captures.
- Back stopped display polling on hardware: the collector's authenticated display read counter remained 1 -> 1 while the collector continued receiving hook events. The app was reopened for the owner afterward.

## Automated checks

- Clean `npm ci`: passed.
- TypeScript check and bundled official BUSY CLI build: passed.
- `npm test`: 16 passed, covering hook privacy, missing/malformed/oversized input, fail-open behavior, separate ingest/display authorization, session separation, stable labels, late/old-turn events, approval signals, stale/retained state, Back during pending work, offline/settings behavior and draw coalescing.
- `npm audit`: zero reported vulnerabilities at validation time. Vite 8.1.6 is used by both the app project and the official CLI through an explicit override.

## Boundaries

- A separate real CLI turn has not yet been observed by the agent. Both local desktop and CLI use the documented Codex hook contract; their event mapping is tested. Custom CODEX_HOME, WSL and remote hosts need their own setup and are not covered by the Windows hardware validation.
- No real approval denial, long-running approved tool, interruption or arbitrary concurrent-client stress scenario was induced. WAIT represents the last observed approval signal and can lag until the next model/end/interruption event.
- Stop means the turn ended, not that the requested work succeeded. Inactivity becomes NO DATA rather than inferred completion.
- Monitoring uses only local metadata. No extra OpenAI API requests, external session relay or additional cloud account was used by the monitor.
- Catalog approval and publication are separate from source publication and local validation; no catalog acceptance is claimed here.
