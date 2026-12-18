import test from "node:test";
import assert from "node:assert/strict";
import { unlocked } from "../src/lib/demo-rewards.ts";
const paid = {
  sid: "local",
  status: "done",
  totals: { items: 200000, discount: 0 },
};
test("paid threshold and same shop required", () => {
  assert.equal(unlocked("local", [paid]), true);
  assert.equal(unlocked("other", [paid]), false);
  assert.equal(
    unlocked("local", [{ ...paid, totals: { items: 199999, discount: 0 } }]),
    false,
  );
  assert.equal(unlocked("local", [{ ...paid, status: "sent" }]), false);
});
test("new purchase consumes discount but cancellation restores it", () => {
  const used = { ...paid, totals: { items: 250000, discount: 5000 } };
  assert.equal(unlocked("local", [used, paid]), false);
  assert.equal(
    unlocked("local", [{ ...used, status: "canceled" }, paid]),
    true,
  );
});
