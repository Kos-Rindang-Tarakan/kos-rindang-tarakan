import { beforeEach, describe, expect, mock, test } from "bun:test";

const wahaState = {
  status: "WORKING",
  calls: [] as string[],
  failGet: false
};

function resetWahaState(): void {
  wahaState.status = "WORKING";
  wahaState.calls.length = 0;
  wahaState.failGet = false;
}

// Promise-returning mocks (not async arrows): oxlint no-floating-promises.
void mock.module("@/lib/wahaClient", () => ({
  createWahaClient: () => ({
    getSessionStatus: () => {
      if (wahaState.failGet) return Promise.reject(new Error("connect ECONNREFUSED"));
      return Promise.resolve({ name: "admin-kos-rindang-session", status: wahaState.status });
    },
    createSession: () => {
      wahaState.calls.push("create");
      wahaState.status = "STOPPED";
      return Promise.resolve();
    },
    startSession: () => {
      wahaState.calls.push("start");
      wahaState.status = "SCAN_QR_CODE";
      return Promise.resolve();
    },
    restartSession: () => {
      wahaState.calls.push("restart");
      wahaState.status = "SCAN_QR_CODE";
      return Promise.resolve();
    },
    getQrCode: () => {
      wahaState.calls.push("qr");
      return Promise.resolve("data:image/png;base64,AAA");
    }
  })
}));

const adminWhatsapp = await import("@/services/admin/whatsapp");

beforeEach(resetWahaState);

describe("ensureWhatsAppSession", () => {
  test("creates and starts a missing session", async () => {
    wahaState.status = "NOT_CREATED";

    const result = await adminWhatsapp.ensureWhatsAppSession();

    expect(wahaState.calls).toEqual(["create", "start"]);
    expect(result.status).toBe("SCAN_QR_CODE");
  });

  test("restarts a FAILED session", async () => {
    wahaState.status = "FAILED";

    await adminWhatsapp.ensureWhatsAppSession();

    expect(wahaState.calls).toEqual(["restart"]);
  });

  test("does nothing when already WORKING", async () => {
    wahaState.status = "WORKING";

    await adminWhatsapp.ensureWhatsAppSession();

    expect(wahaState.calls).toEqual([]);
  });
});

describe("getWhatsAppQr", () => {
  test("returns qr null when WORKING without fetching the QR", async () => {
    wahaState.status = "WORKING";

    const result = await adminWhatsapp.getWhatsAppQr();

    expect(result).toEqual({ status: "WORKING", qr: null });
    expect(wahaState.calls).not.toContain("qr");
  });

  test("provisions then returns a fresh QR when not created", async () => {
    wahaState.status = "NOT_CREATED";

    const result = await adminWhatsapp.getWhatsAppQr();

    expect(wahaState.calls).toEqual(["create", "start", "qr"]);
    expect(result.qr).toBe("data:image/png;base64,AAA");
  });
});

describe("getWhatsAppSession", () => {
  test("maps gateway failures to SERVICE_UNAVAILABLE", async () => {
    wahaState.failGet = true;

    expect(adminWhatsapp.getWhatsAppSession()).rejects.toThrow("WhatsApp gateway is unavailable");
  });
});
