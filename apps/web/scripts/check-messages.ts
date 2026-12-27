/**
 * Checks every message id/defaultMessage against src/locales/en.json
 */
import { readFileSync } from "node:fs";

type Extracted = Record<string, { defaultMessage: string }>;

function main() {
  const extracted = JSON.parse(readFileSync(0, "utf8")) as Extracted;

  const en = JSON.parse(readFileSync(new URL("../src/locales/en.json", import.meta.url), "utf8")) as Record<
    string,
    string
  >;

  const missing: Array<string> = [];
  const mismatched: Array<string> = [];

  for (const [id, { defaultMessage }] of Object.entries(extracted)) {
    if (!(id in en)) {
      missing.push(id);
      continue;
    }
    if (en[id] !== defaultMessage) {
      mismatched.push(id);
    }
  }

  if (missing.length === 0 && mismatched.length === 0) {
    console.log(`check-messages: ${Object.keys(extracted).length} message ids in sync with en.json.`);
    return;
  }

  if (missing.length) {
    console.error(`Missing from src/locales/en.json (${missing.length}):`);
    for (const id of missing) {
      console.error(`  ${id}`);
    }
  }
  if (mismatched.length) {
    console.error(`\ndefaultMessage differs from src/locales/en.json (${mismatched.length}):`);
    for (const id of mismatched) {
      console.error(`  ${id}`);
    }
  }
  process.exitCode = 1;
}

main();
