# Codex Sessions

See local Codex activity on your BUSY Bar: working, using a tool, waiting for approval, idle, interrupted or turn ended. Browse observed sessions with the wheel, with project names and activity details on the back screen.

## Requirements

- An **awake computer running the included Node.js 24 companion**. Windows background helpers require PowerShell 7.
- Codex desktop or CLI with lifecycle hooks and the supported hook review flow. Desktop events were tested on Windows; a separate real CLI turn and macOS/Linux hardware use have not been independently validated.
- BUSY Bar with API 27.16.0 or newer; tested on firmware 1.5.1.
- Network access from BUSY Bar to the companion computer. Keeping them on the same trusted LAN is the simplest setup; the computer can use Ethernet.

The monitor needs no additional OpenAI API key, account or cloud service. Codex itself continues using its normal model/account connection. Cloud-only conversations without local hooks are not covered.

## Setup

1. Install the app on BUSY Bar and download the companion source from the repository linked on this page. Keep the extracted folder in a permanent location.
2. Follow the README to run the companion setup with the computer's LAN IPv4 address. It creates private tokens and merges observer commands into your Codex hooks file, preserving existing hooks.
3. Review and trust these commands through **Codex Settings > Hooks** on desktop or **/hooks** in the CLI. No trust bypass is used.
4. Start the companion. In the bar's web interface, open **Apps > Codex Sessions > Settings** and set the **Companion URL** and **Companion display token** from the private configuration.
5. Save, launch the app and submit a Codex prompt. Older chats appear only after emitting an observed event. Desktop and CLI must use the configured Codex home.

The companion must remain running. No automatic startup or firewall rule is installed. Full commands, configuration paths, removal and troubleshooting are in the repository README.

## Controls

- **Wheel:** select a session.
- **OK / wheel press:** toggle the state explanation and short opaque session ID on the back screen.
- **Start:** refresh or retry setup.
- **Back:** exit. The app stays closed until launched again.

## States and limits

**WAIT** means an approval-request signal was observed; handle approvals in Codex. It may lag until the next model/end/interruption event. Buttons cannot approve or control sessions.

**DONE** means the turn ended, not that the task succeeded or tests passed. **NO DATA** means no recent event, not completion. Project labels are sanitized folder basenames, not chat titles. Client origin is not identified reliably.

**NO SESSIONS:** check hook trust and send a prompt. **NO BRIDGE:** start the companion and check the URL, computer IP and firewall. **BAD KEY:** match the companion display token, not an OpenAI API key or the bar password.

## Privacy

Only opaque identifiers, a sanitized project label and activity metadata are processed. No prompts, responses, commands, tool data or full paths are retained or forwarded. Session metadata stays in memory and expires after one hour. Local HTTP is not encrypted; use a trusted network. Read the [privacy policy](https://github.com/cassiodeveloper/codex-sessions-busybar/blob/main/PRIVACY.md).

Independent community project, not affiliated with OpenAI or BUSY.
