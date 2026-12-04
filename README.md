# Codex Sessions for BUSY Bar

[Source and issues](https://github.com/cassiodeveloper/codex-sessions-busybar) · [Privacy](PRIVACY.md) · [Validation](VALIDATION.md)

A local, read-only session monitor for Codex desktop and CLI. Browse recent observed sessions with the wheel and see whether the last reported activity is working, using a tool, requesting approval, interrupted or finished.

**No additional cloud service, OpenAI API key or account is required by this monitor.** Codex itself continues using its normal model/account connection. An awake computer running the companion is required while monitoring.

## Architecture

```text
Codex desktop / CLI
  -> trusted observer hook -> loopback-only collector
                               -> authenticated LAN status API
                                    <- BUSY Bar app polls
```

The companion never draws on the bar or launches its app. The installed app owns display/input lifecycle. Back exits and stays exited. The hooks do not approve requests, return instructions, inject context, start turns or control Codex.

## Requirements

- Node.js 24 on the companion computer; PowerShell 7 for the Windows background helpers.
- A Codex build that supports the documented lifecycle hooks and hook trust review. The installed CLI observed during development was `0.173.0-alpha.4.1`; its `hooks` feature was enabled. The desktop distribution was `26.1123.12889.0`.
- BUSY Bar firmware supporting API 27.16.0 or newer; tested on 1.5.1.
- BUSY Bar connected to Wi-Fi and able to reach the computer's LAN IPv4 address. The computer can use Ethernet. USB is optional after installation.
- Desktop and CLI must use the Codex home in which the observer hooks are installed. Custom `CODEX_HOME`, WSL, remote SSH clients and other computers require separate setup; those environments were not validated.

Cloud conversations that never execute these local hooks are outside this version's coverage. The app does not import historical chats or attach to a remote Codex account.

## Setup

From the project directory, install/build the device app:

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
```

Configure the companion with **this computer's LAN address**, for example:

```powershell
node companion/setup.mjs --host 192.168.1.101
```

This creates separate random ingest/display tokens in a private local configuration and merges observer commands into your user `hooks.json`. Existing hooks are preserved; an existing hooks file is backed up before editing. On Windows, the private configuration folder's ACL is restricted to the current user. This configuration is plaintext protected by filesystem permissions, not DPAPI encryption. It must not be published.

Default private configuration:
- Windows: `%LOCALAPPDATA%/CodexStatus/config.json`.
- macOS/Linux: `~/.local/share/CodexStatus/config.json`.

Set `CODEXSTATUS_CONFIG` to use another private config path. Set `CODEX_HOME` when configuring a non-default Codex home.

### Review the hooks in Codex

New hooks do not run until trusted through Codex's supported review flow:
- Desktop: **Settings -> Hooks**, or **Review hooks** when shown in the composer.
- CLI: **`/hooks`**.

Review the entries whose command runs this installation's `companion/hook.mjs`, then trust them. Reopen the client if it has not discovered the configuration yet. No trust-store editing or bypass flags are used by this project. Changes to trusted definitions may require review again.

The observers subscribe to `SessionStart`, `UserPromptSubmit`, `PreModelRequest`, `PreToolUse`, `PostToolUse`, `PermissionRequest`, `Stop`, `Interrupt`, and `SessionEnd`. They run asynchronously and return an empty JSON object; failures are fail-open and cannot authorize or deny an operation.

### Start the companion

Windows background mode:

```powershell
./companion/Start-Companion.ps1
```

Or run in a terminal on any supported Node.js platform:

```sh
node companion/server.mjs
```

No automatic startup or firewall rule is installed. Allow BUSY Bar to reach TCP **17944** on the configured trusted LAN interface if your firewall blocks it. Do not expose the port to the internet.

### Install and configure BUSY Bar

Install `dist/io.github.cassiodeveloper.codex.tgz` through the bar's web interface (**Apps -> Add app**), or use the official CLI:

```powershell
npm.cmd run app:install
```

The default CLI target is USB. For Wi-Fi, append `-- --addr BAR_IP --password LOCAL_HTTP_PASSWORD`. Do not pass an address to the build: the installed app must draw on `localhost`.

Open **Apps -> Codex Sessions -> Settings** in the bar's web interface:
- **Companion URL:** `http://COMPUTER_LAN_IP:17944`.
- **Companion display token:** the `displayToken` value from your private configuration. This is separate from the bar's web password and the loopback ingest token.

On Windows, copy only the display token locally with:

```powershell
$settings = Get-Content "$env:LOCALAPPDATA/CodexStatus/config.json" -Raw | ConvertFrom-Json
$settings.displayToken | Set-Clipboard
```

Paste it into the app settings, save, then launch **Apps -> Codex Sessions -> Start**. The app reads settings at launch. Submit a new Codex message to generate an observed turn; older conversations appear only after emitting a configured event.

## Controls

The front display pairs a colored terminal icon with the current state, session position and project name. Long project names scroll using the firmware's native marquee. Blue indicates model/tool activity, amber an approval signal or interruption, green an ended turn and gray idle or unavailable data; text labels remain visible so color is not the only signal.

The back display shows the selected session, a larger state label, project, state explanation, last activity age and totals for active/waiting sessions. DONE is labeled **Turn ended**, not task success. Only changed display elements are sent, so the activity clock does not restart the project marquee.

| Control | Action |
| --- | --- |
| Wheel | Select a session. The selected ID stays selected across reordering while present. |
| OK / wheel press | Toggle the back-screen detail between the state explanation and short opaque session ID. |
| Start | Refresh, or retry settings when not configured. |
| Back | Exit, clear this app's screen and cancel polling. |

Approvals remain in Codex. The display token only grants access to status; it cannot send events or control a session.

## State semantics and limits

- **WORKING:** a prompt/model-request hook was observed.
- **TOOL:** a tool-start hook was observed.
- **WAIT:** an approval-request hook was observed. It remains until a model request, end or interruption advances the turn; unrelated parallel tool events do not hide an approval signal. It can therefore lag after an approval is resolved while a tool is still running.
- **DONE:** the turn emitted Stop. It does not assert task success or passing tests.
- **STOPPED:** an interruption was observed.
- **IDLE:** session startup without a subsequent turn event.
- **NO DATA:** an active/idle session has had no observed event for ten minutes. Silence never becomes fabricated success.
- **NO SESSIONS:** no retained observed session; check hook trust and send a new prompt.
- **NO BRIDGE / START PC:** the local companion cannot be reached.
- **BAD KEY:** the display token does not match.
- **SETUP:** configure the companion URL/token through the web UI.

Both clients use the same event schema. This version does not claim a reliable desktop/CLI origin badge; project labels and opaque session IDs distinguish sessions. It stores at most 40 sessions in memory, displays up to 20, and removes entries after one hour without events. SessionEnd removes a session from the visible list, but switching away from a conversation does not necessarily emit SessionEnd immediately.

The project label is an ASCII-sanitized working-directory basename, not a chat title. Raw prompts are not used to name sessions. Brief asynchronous event-ordering gaps are possible; terminal states within a turn are guarded against late tool events.

## Privacy and security

The hook immediately reduces stdin to: a hashed session ID, hashed turn ID, event name, sanitized project basename and timestamp. Prompts, answers, commands, tool inputs/outputs, full paths and transcript paths are not retained, logged or sent to the collector/bar. Stored conversation files and Codex databases are not read.

The collector keeps state in memory only. Loopback ingest (`127.0.0.1:17943/events`) and LAN display reads (`COMPUTER_IP:17944/v1/sessions`) use separate tokens. The LAN server exposes only authenticated reads. Local HTTP is not encrypted, so use a trusted network. No telemetry or third-party monitoring endpoint is used.

`GET http://127.0.0.1:17943/health` reports the service PID, accepted event count and session count; it does not expose tokens or conversation contents.

## Stop, remove and troubleshoot

```powershell
./companion/Stop-Companion.ps1
node companion/remove-hooks.mjs
```

The removal helper removes only this installation's exact observer commands and preserves other hooks. Stop the companion first and review/reload Codex as needed. Back separately closes the bar app. Hooks fail open if the collector is absent. Removing or moving the source folder before removing its hooks leaves registered commands pointing to a missing path; remove them before moving the installation, then set up from the new location.

If the bar shows NO SESSIONS, check the desktop Hooks settings or CLI `/hooks`, confirm the client uses the configured Codex home and submit a new message. Trusting hooks does not replay old events. A disabled project/user policy can still prevent a handler from running; do not bypass that policy.

For NO BRIDGE, check that the host is awake, the companion is running, the computer IP is unchanged and the firewall/router allows the bar to reach port 17944. Guest Wi-Fi and client isolation can block access. For BAD KEY, match `displayToken`, save settings and reopen the bar app. Never substitute an OpenAI API key.

## Development and validation

`npm run build` emits a bundled device script and `.tgz`; tests exercise the actual bundle. `npm test` covers Back with pending requests, missing configuration/network, coalesced drawing, session separation, data minimization, terminal/turn ordering, stale retention and separate endpoint authentication. `npm audit` was clean during development. Vite 8.1.6 and a CLI override avoid the vulnerable nested Vite 8.1.4 in the official CLI 0.6.0; the postinstall also fixes its Windows font-map path escaping issue.

Real desktop hook delivery and device screenshots were observed after the owner trusted hooks. CLI event mapping is covered by the shared contract/tests; a separate real CLI turn has not yet been observed by the agent. Approval, interruption and multiple concurrent real sessions still need further user acceptance testing. macOS/Linux instructions are supplied for portable code but have not been independently hardware-tested.

## License and references

MIT. The original terminal menu icons are generated from source; dependencies retain their own licenses. Codex/OpenAI and BUSY trademarks belong to their owners. This is an independent community project.

- [Codex hooks](https://developers.openai.com/codex/hooks)
- [BUSY Bar development](https://docs.busy.app/bar/dev)
- [BUSY Bar catalog publishing](https://docs.busy.app/bar/dev/js-apps/publish-in-catalog)

Catalog publication requires maintainer approval. See the repository's catalog submission link when available; a submission is not proof of publication.
