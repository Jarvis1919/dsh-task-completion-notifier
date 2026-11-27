# Changelog

## 1.0.2

- Prepared public repository, marketplace metadata, release installation links, and bilingual documentation.
- Added a real-popup preview, a 180×180 marketplace icon, screenshot manifest, and Windows CI.
- Constrained the WPF popup to 400 pixels wide with automatic height for reliable text layout.
- Saved the PowerShell script as UTF-8 with BOM so Windows PowerShell 5.1 reads Chinese text correctly.
- Added package, release-metadata, encoding, and artwork regression tests.

## 1.0.1

- Replaced the notification-center toast with an independent WPF desktop popup.
- Fixed popup process lifetime by using an attached, hidden PowerShell process.

## 1.0.0

- Initial local version with turn-completion detection and Windows toast notifications.
