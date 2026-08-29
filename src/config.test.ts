import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { invisibleProdAzure } from "@invisible-labs/sdk/presets";
import { getCoordinatorUrl } from "./config.js";

const COORDINATOR_WS_URL = "COORDINATOR_WS_URL";
const originalCoordinatorUrl = process.env[COORDINATOR_WS_URL];

after(() => {
  if (originalCoordinatorUrl === undefined) {
    delete process.env[COORDINATOR_WS_URL];
  } else {
    process.env[COORDINATOR_WS_URL] = originalCoordinatorUrl;
  }
});

describe("public coordinator route", () => {
  it("uses the public SDK Azure preset by default", () => {
    delete process.env[COORDINATOR_WS_URL];
    assert.equal(getCoordinatorUrl(), invisibleProdAzure());
  });

  it("accepts an explicit route override", () => {
    const override = "wss://example.com/ws-noise";
    process.env[COORDINATOR_WS_URL] = override;
    assert.equal(getCoordinatorUrl(), override);
  });
});
