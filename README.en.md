# Task Completion Notifications

[中文说明](README.md)

A lightweight plugin for **DeepSeek Harness (DSH) on Windows Desktop**. When a main-session turn completes normally, it shows a topmost popup near the bottom-right of the screen so you know the reply is ready.

![Actual task completion popup](docs/preview.png)

## Features

- Shows the conversation title and an excerpt of the final reply when a turn completes.
- Optionally notifies for subagents and for turns that end in an error, abort, blocked state, interruption, or token limit.
- Optional silent mode and a configurable excerpt length.
- Auto-closes after 15 seconds, or closes when clicked.
- Uses an independent WPF popup rather than relying on Windows notification-center banner policy.

A completed turn means that DSH has committed a `turn/end` event whose reason is `completed`. The plugin does not decide whether the underlying business objective is actually achieved, and it does not combine follow-up turns into one notification.

## Install

### From the plugin marketplace

After catalog inclusion, search dshmarket for “Task completion notifications” or `dsh-task-completion-notifier`, then open the entry and install it.

### From a GitHub Release

In the DSH plugin manager, choose to add a plugin and paste this package URL:

```text
https://github.com/Jarvis1919/dsh-task-completion-notifier/releases/download/v1.0.2/dsh-task-completion-notifier-1.0.2.tgz
```

Or use the DSH CLI, replacing `<profile>` with your profile name:

```sh
dsh plugin --profile <profile> add -w "https://github.com/Jarvis1919/dsh-task-completion-notifier/releases/download/v1.0.2/dsh-task-completion-notifier-1.0.2.tgz"
```

### From source

The repository has no build step or install script, so it can also be installed directly:

```sh
dsh plugin --profile <profile> add github:Jarvis1919/dsh-task-completion-notifier
```

## Usage

1. Install and enable `task-completion-notifier`.
2. Use a main session normally; a desktop popup appears when the reply turn ends.
3. Adjust these settings in the plugin settings page:

| Setting | Default | Behavior |
| --- | --- | --- |
| `includeSubagents` | `false` | Also notify for subagent turns. Parallel subagents can produce several popups. |
| `notifyOnIncomplete` | `false` | Also notify for errors, aborts, blocked or interrupted turns, and token-limit endings. |
| `silent` | `false` | Show the popup without playing a sound. |
| `summaryLength` | `160` | Maximum excerpt length, from 40 to 400 characters. This is truncated source text, not an AI-generated summary. |

Notification text and setting labels are currently in Chinese.

## Privacy and security

- The plugin reads only the session-end event, session title, and final assistant text exposed by the current Host, and uses them to create a local popup.
- It performs no network uploads or telemetry, reads no account credentials, and has no npm runtime dependencies.
- The popup is drawn by WPF through the fixed, bundled `windows-toast.ps1`, launched with Windows PowerShell. Process arguments are passed as an array rather than concatenated into a shell command.
- `-ExecutionPolicy Bypass` is used for the individual process because the default Windows policy can prohibit local scripts. It does not change the system policy and does not download or execute remote scripts.
- The reply excerpt is visible on the computer screen. Take care when sharing your screen because it can contain conversation content.

## Limitations

- Windows desktop Hosts only; other platforms do not display a notification.
- Clicking the popup closes it; it does not navigate back to the session.
- The message is an excerpt of the final reply, not a newly generated AI summary.
- Subagent notifications are off by default. When enabled, each qualifying subagent turn produces its own notification.

## Development and verification

Node.js 22 or newer is required. Unit tests need no dependency installation:

```sh
npm run check
npm test
npm pack --dry-run
```

To display a real test popup for five seconds:

```sh
npm run test:manual
```

The manual test displays a real window and is deliberately excluded from the automated unit tests.

## License

[MIT](LICENSE)
