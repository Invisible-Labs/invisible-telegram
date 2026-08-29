import assert from "node:assert/strict";
import { after, mock, test } from "node:test";
import { invisibleProdAzure } from "@invisible-labs/sdk/presets";

const MIN_ENTRY_AMOUNT_LAMPORTS = 1_500_000_000;
const DEPOSIT_LIFETIME_MS = 60_000;
const SWAP_ID = "swap-1";
const SYNC_SECRET = new Uint8Array(32).fill(1);
const RECOVERY_CODE = new Uint8Array(32).fill(2);
const RECOVERY_CODE_HEX = "02".repeat(32);
const DEPOSIT_ADDRESS = "CWphQhNYhrRo8hzWToYGYjor3CybNMgrQGYMXoon8Y7x";
const TELEGRAM_USER_ID = "telegram-user-1";

let createSessionOptions: unknown;
let contractRequestArgs: unknown;
let refundArgs: unknown;

const sdkMock = mock.module("@invisible-labs/sdk", {
  namedExports: {
    closeSession() {},
    async createSession(options: unknown) {
      createSessionOptions = options;
      return { attested: true };
    },
  },
});

const userSdkMock = mock.module("@invisible-labs/sdk/user", {
  namedExports: {
    INSTANT_PAYOUT_WINDOW_MS: 0,
    MIN_ENTRY_AMOUNT_LAMPORTS,
    async contractRequest(_session: unknown, args: unknown) {
      contractRequestArgs = args;
      return {
        swapId: SWAP_ID,
        depositAddress: DEPOSIT_ADDRESS,
        amountLamports: MIN_ENTRY_AMOUNT_LAMPORTS,
        depositExpiresAtMs: Date.now() + DEPOSIT_LIFETIME_MS,
        syncSecret: SYNC_SECRET,
        recoveryCodeHex: RECOVERY_CODE_HEX,
      };
    },
    recoveryCodeFromHex() {
      return RECOVERY_CODE;
    },
    async requestRefund(_session: unknown, args: unknown) {
      refundArgs = args;
      return { accepted: true, requestId: "refund-1" };
    },
    async sync() {
      throw new Error("sync is not expected in this test");
    },
  },
});

after(() => {
  sdkMock.restore();
  userSdkMock.restore();
});

test("uses the public session API and correlates refunds", async () => {
  delete process.env.COORDINATOR_WS_URL;
  const { InvisibleService } = await import("./invisible-service.js");
  const service = new InvisibleService();

  const transfer = await service.createTransfer(TELEGRAM_USER_ID);
  await service.requestTransferRefund(TELEGRAM_USER_ID, transfer.transferId);

  assert.deepEqual(createSessionOptions, {
    coordinatorUrl: invisibleProdAzure(),
  });
  assert.equal(
    (contractRequestArgs as { amountLamports: number }).amountLamports,
    MIN_ENTRY_AMOUNT_LAMPORTS,
  );
  assert.deepEqual(refundArgs, {
    swapId: SWAP_ID,
    syncSecret: SYNC_SECRET,
    recoveryCode: RECOVERY_CODE,
  });

  service.close();
});
