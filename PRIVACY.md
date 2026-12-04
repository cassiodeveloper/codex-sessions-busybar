# Privacy

Codex Sessions is a local, read-only activity monitor. The app publisher operates no telemetry collector or monitoring cloud service for this app.

## Data flow

Codex passes hook input to a local observer process. The process reads that input transiently and immediately reduces it to a hashed session ID, hashed turn ID, lifecycle event, sanitized working-directory basename (up to 24 ASCII characters) and observation timestamp. Raw prompts, responses, commands, tool arguments/results, original identifiers and full paths are not stored, logged or sent to the collector or BUSY Bar.

The observer sends the reduced event to an authenticated loopback endpoint. The companion retains at most 40 sessions in memory and serves up to 20 normalized session records to the authenticated BUSY Bar app. Records expire after one hour without events and are lost when the companion stops. The display receives an opaque session ID, project label, state and activity age. The health endpoint on loopback reports process and aggregate counters.

A project folder's name may itself reveal personal or confidential information. It is shown on the bar and available to anyone who can authenticate to your companion. Hashed identifiers are pseudonymous, not a guarantee of anonymity.

## Credentials and network

Setup creates separate random ingest and display tokens in a private local configuration. On Windows, setup restricts the configuration directory to the current user with filesystem permissions. The file is plaintext, not encrypted. The display token and companion URL are also saved in BUSY Bar settings.

LAN traffic uses HTTP and is not encrypted. Use a trusted network and do not expose the companion to the internet. This app does not control Codex approvals or sessions. Normal Codex communication with its model provider follows that provider's own policies and is separate from this monitor.

## Removal

Follow the README to stop the companion and remove this installation's hook commands. Uninstall the bar app and delete your private configuration and its hook backups when no longer needed. Removing hooks preserves other registered handlers. Do not publish private configuration files or logs.

## Contact

Report non-sensitive questions through [GitHub issues](https://github.com/cassiodeveloper/codex-sessions-busybar/issues). Never include tokens, prompts, transcripts or other private data in a public issue.
