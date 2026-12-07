# Security and privacy

ReplyLedger is deliberately local and narrow.

- It does not read an email account or send messages.
- It does not make network requests.
- It reads only the reply resources bundled inside the app.
- It reads the clipboard only to suggest a value when the clipboard already contains a complete-looking email address.
- It writes to a Numbers file only after the user chooses **Record as sent**.
- It stores the selected Numbers file path in the app's local macOS preferences.

Reply templates can contain sensitive information. Do not place passwords, API keys, private portal links or confidential transcripts in templates intended for distribution.

To report a vulnerability, open a GitHub security advisory in the eventual project repository rather than posting secrets in a public issue.
