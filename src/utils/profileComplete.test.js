import { enablerProfileComplete, pathfinderProfileComplete } from "./profileComplete";

describe("enablerProfileComplete", () => {
  test("needs both an organisation name and a role", () => {
    expect(enablerProfileComplete({ name: "Repro Org", role: "Programme Manager" })).toBe(true);
    expect(enablerProfileComplete({ name: "Repro Org", role: "" })).toBe(false);
    expect(enablerProfileComplete({ name: "", role: "Programme Manager" })).toBe(false);
    expect(enablerProfileComplete({ name: "orgrepro", role: null })).toBe(false);
  });
});

describe("pathfinderProfileComplete", () => {
  test("needs both first and last name", () => {
    expect(pathfinderProfileComplete({ first_name: "Ada", last_name: "Okeke" })).toBe(true);
    expect(pathfinderProfileComplete({ first_name: "Ada", last_name: "" })).toBe(false);
  });
});
