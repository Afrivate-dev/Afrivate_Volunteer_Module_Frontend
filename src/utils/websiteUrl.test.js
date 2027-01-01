import { isValidWebsite, normalizeWebsiteForStorage } from "./websiteUrl";

describe("websiteUrl", () => {
  test("leaves empty websites valid", () => {
    expect(isValidWebsite("")).toBe(true);
    expect(isValidWebsite("   ")).toBe(true);
    expect(normalizeWebsiteForStorage("")).toBe("");
  });

  test("accepts addresses with or without a scheme", () => {
    expect(isValidWebsite("https://yourwebsite.com")).toBe(true);
    expect(isValidWebsite("yourwebsite.com")).toBe(true);
    expect(normalizeWebsiteForStorage("yourwebsite.com")).toBe("https://yourwebsite.com");
  });

  test("rejects incomplete or unsafe addresses", () => {
    expect(isValidWebsite("not a url")).toBe(false);
    expect(isValidWebsite("notaurl")).toBe(false);
    expect(isValidWebsite("javascript:alert(1)")).toBe(false); // eslint-disable-line no-script-url
    expect(isValidWebsite("https://")).toBe(false);
  });
});
