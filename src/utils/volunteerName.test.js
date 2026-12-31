import { volunteerDisplayName, volunteerDisplayNameOrUnknown } from "./volunteerName";

describe("volunteerDisplayName", () => {
  test("uses the volunteer profile first and last name", () => {
    expect(
      volunteerDisplayName({
        username: "volrepro",
        pathfinder_profile: { first_name: "Ada", last_name: "Okeke" },
      })
    ).toBe("Ada Okeke");
  });

  test("reads the name from the application contact block", () => {
    expect(
      volunteerDisplayName({
        username: "volrepro",
        cover_letter: "Contact details:\nFull name: Ada Okeke\nEmail: vol.repro@example.com\n\nWhy I am applying:\nWeekend garden care.",
      })
    ).toBe("Ada Okeke");
  });

  test("falls back to the username when no real name is present", () => {
    expect(volunteerDisplayName({ username: "volrepro" })).toBe("volrepro");
  });

  test("returns the recorded-name fallback when nothing usable is present", () => {
    expect(volunteerDisplayNameOrUnknown({})).toBe("Name not recorded");
  });
});
