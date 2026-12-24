import { validateMaxFileSize } from "./documentLimits";

function fakeFile(size) {
  return { name: "cv.pdf", type: "application/pdf", size };
}

test("rejects a document over 10 MB", () => {
  const error = validateMaxFileSize(fakeFile(10 * 1024 * 1024 + 1));
  expect(error).toMatch(/Max size is 10 MB/);
});

test("accepts a document under the limit", () => {
  expect(validateMaxFileSize(fakeFile(1200))).toBeNull();
});
