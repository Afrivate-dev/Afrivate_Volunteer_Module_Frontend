import { startApiKeepAlive, stopApiKeepAlive, wakeApi } from "./wakeApi";

describe("wakeApi", () => {
  beforeEach(() => {
    stopApiKeepAlive();
    global.fetch = jest.fn(() => Promise.resolve({ ok: true }));
  });

  afterEach(() => {
    stopApiKeepAlive();
  });

  test("pings the API health endpoint", async () => {
    await wakeApi();
    expect(global.fetch).toHaveBeenCalledWith(
      "https://afrivate-backend-0z4m.onrender.com/api/health/",
      { method: "GET", cache: "no-store" }
    );
  });

  test("starts with one health ping", async () => {
    startApiKeepAlive();
    expect(global.fetch).toHaveBeenCalledTimes(1);
    await Promise.resolve();
  });
});
