# ReplyLedger

ReplyLedger is a small, local macOS app for people who repeatedly send one of several long replies and need a reliable record without adopting a full CRM.

Choose a reply, copy it to the clipboard, paste and send it yourself, then return to ReplyLedger and explicitly choose **Record as sent**. ReplyLedger can append the reply label, recipient address and date to a Numbers spreadsheet.

It does not read Mail, send messages or use the network.

## Requirements

- macOS
- Apple Numbers if spreadsheet logging is enabled
- Node.js 20 or later and the macOS command-line developer tools to rebuild the app

## Try the included example

1. Open `examples/ReplyLedger Tracker.csv` in Numbers.
2. Convert the first row into a header row if Numbers has not already done so.
3. Rename the sheet to `Sent Replies`.
4. Save it as a Numbers document.
5. Run `npm run build`.
6. Unzip `dist/ReplyLedger-macOS.zip` and open ReplyLedger.
7. The first time you record a send, choose the Numbers file you created.

The app may ask for permission to automate Numbers. It needs that permission only to append the row you confirm.

## Add your own replies

Edit `config.json` and add an entry:

```json
{
  "title": "Resource pack",
  "slug": "resource-pack",
  "trackerLabel": "Resource pack"
}
```

Then create `replies/resource-pack.txt`. Reply files are ordinary UTF-8 plain text.

Run:

```sh
npm test
npm run build
```

The validator refuses duplicate titles or slugs, missing reply files, empty replies and malformed tracker configuration.

## Configure the ledger

The default tracker configuration is:

```json
{
  "enabled": true,
  "sheetName": "Sent Replies",
  "headers": ["Reply", "Email Address", "Date Sent"]
}
```

You may change the sheet and column labels. The selected Numbers document must contain exactly one matching table on the named sheet. Set `enabled` to `false` for a clipboard-only app.

ReplyLedger remembers the chosen tracker path locally. Choose **Choose a different tracker…** from the app when you need to replace it.

## Deliberate safety boundaries

- Copying is not sending.
- A copied reply is not recorded automatically.
- Invalid email addresses are rejected before tracking.
- ReplyLedger refuses to write if it cannot identify exactly one matching table.
- If a spreadsheet write fails, ReplyLedger attempts to remove the incomplete row and reports the failure.

See [SECURITY.md](SECURITY.md) for the full privacy boundary.

## Distribution

The build is ad-hoc signed for local use. Public binary distribution may require an Apple Developer ID signature and notarisation. Publishing the source and allowing users to build locally avoids pretending that an ad-hoc signature is a notarised release.

The repository maintainer can run `Publish ReplyLedger.command` locally to authenticate with GitHub, create or update the public repository and apply the project's discovery topics. The script uses GitHub's own browser login and contains no token.

## Licence

MIT. See [LICENSE](LICENSE).
