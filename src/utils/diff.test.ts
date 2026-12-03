import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { QuestionnaireDiff } from "./api.ts";
import { formatValue, summarizeDiff } from "./diff.ts";

const empty: QuestionnaireDiff = {
  fields: {},
  questions: { added: [], removed: [], changed: [], reordered: false },
};

describe("summarizeDiff", () => {
  it("is empty when nothing changed", () => {
    assert.equal(summarizeDiff(empty).empty, true);
  });

  it("counts fields and questions", () => {
    const summary = summarizeDiff({
      fields: { title: { from: "A", to: "B" } },
      questions: {
        added: [{ link_id: "4", text: "x", type: "string" }],
        removed: [],
        changed: [{ link_id: "1", text: "y", fields: {} }],
        reordered: false,
      },
    });
    assert.deepEqual(
      [summary.fields, summary.added, summary.removed, summary.changed],
      [1, 1, 0, 1],
    );
    assert.equal(summary.empty, false);
  });

  it("a reorder alone is a change", () => {
    const summary = summarizeDiff({
      ...empty,
      questions: { ...empty.questions, reordered: true },
    });
    assert.equal(summary.empty, false);
  });
});

describe("formatValue", () => {
  it("shows a dash for missing values", () => {
    assert.equal(formatValue(null), "-");
    assert.equal(formatValue(undefined), "-");
    assert.equal(formatValue(""), "-");
  });

  it("serializes objects and bounds the length", () => {
    assert.equal(formatValue({ a: 1 }), '{"a":1}');
    assert.equal(formatValue(false), "false");
    const long = formatValue("x".repeat(200));
    assert.equal(long.length, 80);
    assert.ok(long.endsWith("…"));
  });
});
