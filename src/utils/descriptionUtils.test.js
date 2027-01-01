import { descriptionExcerpt } from "./descriptionUtils";

describe("descriptionExcerpt", () => {
  test("strips internal markers from a combined description", () => {
    const text = [
      "[DESCRIPTION]",
      "Help pack weekend food parcels.",
      "",
      "[KEY_RESPONSIBILITIES]",
      "Sort donations and greet visitors.",
    ].join("\n");
    const excerpt = descriptionExcerpt(text);
    expect(excerpt).toContain("Help pack weekend food parcels.");
    expect(excerpt).toContain("Sort donations and greet visitors.");
    expect(excerpt).not.toContain("[DESCRIPTION]");
    expect(excerpt).not.toContain("[KEY_RESPONSIBILITIES]");
  });
});
