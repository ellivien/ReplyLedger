ObjC.import("AppKit");
ObjC.import("Foundation");

const host = Application.currentApplication();
host.includeStandardAdditions = true;

function resourcePath(relativePath) {
  return `${$.NSBundle.mainBundle.resourcePath.js}/${relativePath}`;
}

function readUtf8(path) {
  const text = $.NSString.stringWithContentsOfFileEncodingError(
    $(path),
    $.NSUTF8StringEncoding,
    null
  );
  if (!text) throw new Error(`Could not read resource: ${path}`);
  return text.js;
}

const config = JSON.parse(readUtf8(resourcePath("config.json")));
const appName = config.appName || "ReplyLedger";
const trackerConfig = config.tracker || { enabled: false };
const trackerPathKey = `${config.bundleIdentifier || "org.replyledger.macos"}.trackerPath`;

function copyPlainText(value) {
  const pasteboard = $.NSPasteboard.generalPasteboard;
  pasteboard.clearContents;
  pasteboard.setStringForType($(value), $.NSPasteboardTypeString);
}

function clipboardPlainText() {
  const value = $.NSPasteboard.generalPasteboard.stringForType($.NSPasteboardTypeString);
  return value ? value.js : "";
}

function normaliseEmail(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\s\u00A0]+/g, "")
    .trim();
}

function looksLikeEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function suggestedRecipient() {
  const candidate = normaliseEmail(clipboardPlainText());
  return looksLikeEmail(candidate) ? candidate : "";
}

function readReply(slug) {
  return readUtf8(resourcePath(`Replies/${slug}.txt`));
}

function savedTrackerPath() {
  const value = $.NSUserDefaults.standardUserDefaults.stringForKey($(trackerPathKey));
  return value ? value.js : null;
}

function rememberTrackerPath(path) {
  $.NSUserDefaults.standardUserDefaults.setObjectForKey($(path), $(trackerPathKey));
  $.NSUserDefaults.standardUserDefaults.synchronize;
}

function fileExists(path) {
  return $.NSFileManager.defaultManager.fileExistsAtPath($(path));
}

function chooseTracker() {
  const selected = host.chooseFile({
    withPrompt: trackerConfig.filePrompt || "Choose the Numbers file ReplyLedger should update.",
    ofType: ["com.apple.iwork.numbers.sffnumbers"]
  });
  const path = selected.toString();
  if (!/\.numbers$/i.test(path)) {
    throw new Error("Please choose a Numbers document (.numbers). Nothing was recorded.");
  }
  rememberTrackerPath(path);
  return path;
}

function trackerPath() {
  const saved = savedTrackerPath();
  if (saved && fileExists(saved)) return saved;
  return chooseTracker();
}

function askForRecipient(replyTitle) {
  while (true) {
    const answer = host.displayDialog(
      `Enter the recipient email address for “${replyTitle}”. It remains local and is written to Numbers only if you later choose Record as sent.`,
      {
        withTitle: appName,
        defaultAnswer: suggestedRecipient(),
        buttons: ["Cancel", "Copy reply only", "Continue"],
        defaultButton: "Continue",
        cancelButton: "Cancel"
      }
    );

    if (answer.buttonReturned === "Copy reply only") return null;
    const email = normaliseEmail(answer.textReturned);
    if (looksLikeEmail(email)) return email;

    host.displayAlert("That does not look like a complete email address.", {
      as: "warning",
      message: "Check it and try again. Nothing has been recorded."
    });
  }
}

function findNamedItem(items, wantedName, kind) {
  const names = items.name();
  const index = names.indexOf(wantedName);
  if (index < 0) {
    throw new Error(`The selected tracker has no ${kind} named “${wantedName}”. Nothing was recorded.`);
  }
  return items.at(index);
}

function rowValues(row, count) {
  const values = [];
  for (let index = 0; index < count; index += 1) {
    values.push(String(row.cells.at(index).value() || "").trim());
  }
  return values;
}

function valuesMatch(actual, expected) {
  return expected.every((value, index) => actual[index] === value);
}

function resolveTrackerTable(sheet) {
  const expected = trackerConfig.headers;
  const matches = [];

  for (const table of sheet.tables()) {
    if (Number(table.columnCount()) < expected.length || Number(table.rowCount()) < 1) continue;
    const columnNames = table.columns.name().slice(0, expected.length).map(value => String(value || "").trim());
    const firstRowValues = rowValues(table.rows.at(0), expected.length);

    if (valuesMatch(columnNames, expected)) {
      matches.push({
        table,
        firstDataRowIndex: Number(table.headerRowCount()) >= 1 ? 1 : 0
      });
    } else if (valuesMatch(firstRowValues, expected)) {
      matches.push({ table, firstDataRowIndex: 1 });
    }
  }

  if (matches.length !== 1) {
    throw new Error(`The “${trackerConfig.sheetName}” sheet must contain exactly one table beginning ${expected.join(", ")}. Nothing was recorded.`);
  }
  return matches[0];
}

function nextDataRow(table, firstDataRowIndex) {
  const rows = table.rows();
  let lastUsedIndex = firstDataRowIndex - 1;

  for (let index = firstDataRowIndex; index < rows.length; index += 1) {
    if (String(rows[index].cells.at(0).value() || "").trim()) lastUsedIndex = index;
  }

  const targetIndex = lastUsedIndex + 1;
  const oldRowCount = Number(table.rowCount());
  if (targetIndex >= oldRowCount) table.rowCount = oldRowCount + 1;
  return { row: table.rows.at(targetIndex), oldRowCount };
}

function appendTrackerRow(path, replyLabel, email, sentAt) {
  const numbers = Application("Numbers");
  const document = numbers.open(Path(path));
  const sheet = findNamedItem(document.sheets, trackerConfig.sheetName, "sheet");
  const resolved = resolveTrackerTable(sheet);
  const target = nextDataRow(resolved.table, resolved.firstDataRowIndex);

  try {
    target.row.cells.at(0).value = replyLabel;
    target.row.cells.at(1).value = email;
    target.row.cells.at(2).value = sentAt;
    document.save();
  } catch (error) {
    try {
      if (Number(resolved.table.rowCount()) > target.oldRowCount) {
        resolved.table.rowCount = target.oldRowCount;
      } else {
        target.row.cells.at(0).value = "";
        target.row.cells.at(1).value = "";
        target.row.cells.at(2).value = "";
      }
    } catch (_) {}
    throw error;
  }
}

function recordSend(replyLabel, email) {
  try {
    appendTrackerRow(trackerPath(), replyLabel, email, new Date());
    return true;
  } catch (error) {
    host.displayAlert("The send was not recorded.", {
      as: "critical",
      message: String(error.message || error)
    });
    return false;
  }
}

function copyOnlyConfirmation(replyTitle) {
  return host.displayDialog(`Copied “${replyTitle}” to the clipboard.`, {
    withTitle: appName,
    buttons: ["Done", "Copy another"],
    defaultButton: "Done"
  }).buttonReturned === "Copy another";
}

function trackedConfirmation(reply, email) {
  const answer = host.displayDialog(
    `“${reply.title}” is on the clipboard. Paste and send it in your email app, then return here and choose Record as sent.`,
    {
      withTitle: appName,
      buttons: ["Do not record", "Copy another", "Record as sent"],
      defaultButton: "Record as sent"
    }
  );

  if (answer.buttonReturned === "Record as sent") {
    if (!recordSend(reply.trackerLabel, email)) return false;
    const next = host.displayDialog(`Recorded “${reply.title}” as sent.`, {
      withTitle: appName,
      buttons: ["Done", "Choose a different tracker", "Copy another"],
      defaultButton: "Done"
    }).buttonReturned;

    if (next === "Choose a different tracker") {
      chooseTracker();
      return false;
    }
    return next === "Copy another";
  }

  return answer.buttonReturned === "Copy another";
}

function run() {
  while (true) {
    const extraChoice = trackerConfig.enabled ? ["Choose a different tracker…"] : [];
    const selected = host.chooseFromList(config.replies.map(reply => reply.title).concat(extraChoice), {
      withTitle: appName,
      withPrompt: "Choose a reply to copy:",
      okButtonName: "Copy reply",
      cancelButtonName: "Close"
    });

    if (!selected) return;
    if (selected[0] === "Choose a different tracker…") {
      chooseTracker();
      continue;
    }

    const reply = config.replies.find(item => item.title === selected[0]);
    if (!reply) throw new Error(`Unknown reply choice: ${selected[0]}`);

    const email = trackerConfig.enabled ? askForRecipient(reply.title) : null;
    copyPlainText(readReply(reply.slug));

    const copyAnother = email
      ? trackedConfirmation(reply, email)
      : copyOnlyConfirmation(reply.title);
    if (!copyAnother) return;
  }
}
