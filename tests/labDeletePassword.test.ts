import assert from "node:assert/strict";
import { doesLabDeletePasswordMatch } from "../src/lib/labDeleteAuth";

assert.equal(doesLabDeletePasswordMatch("aabbcc", "aabbcc"), true, "accepts the configured password");
assert.equal(doesLabDeletePasswordMatch("wrong", "aabbcc"), false, "rejects a wrong password");
assert.equal(doesLabDeletePasswordMatch("", "aabbcc"), false, "rejects an empty password");
assert.equal(doesLabDeletePasswordMatch(undefined, "aabbcc"), false, "rejects a missing password");
assert.equal(doesLabDeletePasswordMatch("aabbcc", ""), false, "rejects an unconfigured password");

console.log("Lab deletion password tests passed.");
