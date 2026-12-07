# Contributing

Small, focused contributions are welcome.

1. Keep ReplyLedger local-only. New networking, email-account access or automatic sending is out of scope.
2. Preserve the explicit **Record as sent** confirmation. Copying a reply must never silently create a ledger entry.
3. Do not commit real recipient addresses, private tracker files or confidential reply templates.
4. Run `npm test` and `npm run build` before proposing a change.
5. Explain any additional macOS permissions clearly in the pull request and README.
