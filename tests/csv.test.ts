import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../src/lib/csv.ts";

test("neutralises spreadsheet formulas", () => {
  assert.equal(toCsv([["=SUM(A1)", "-cmd|calc", "+1", "@SUM"]]), "'=SUM(A1),'-cmd|calc,'+1,'@SUM");
});

test("quotes commas, quotes and newlines", () => {
  assert.equal(
    toCsv([
      ["company", "notes"],
      ["Acme, Inc.", 'She said "yes"\nawaiting reply'],
    ]),
    'company,notes\r\n"Acme, Inc.","She said ""yes""\nawaiting reply"'
  );
});
