import { clampPhotoOffset, validateProfilePhoto } from "./profilePhoto";

function fakeFile({ name, type, size }) {
  return { name, type, size };
}

test("rejects a photo over 5 MB before crop", () => {
  const error = validateProfilePhoto(
    fakeFile({ name: "face.jpg", type: "image/jpeg", size: 5 * 1024 * 1024 + 1 })
  );
  expect(error).toMatch(/Max size is 5 MB/);
});

test("accepts a JPEG under the limit", () => {
  expect(
    validateProfilePhoto(fakeFile({ name: "face.jpg", type: "image/jpeg", size: 1200 }))
  ).toBeNull();
});

test("rejects GIF even if the browser labels it as an image", () => {
  const error = validateProfilePhoto(
    fakeFile({ name: "face.gif", type: "image/gif", size: 1200 })
  );
  expect(error).toMatch(/JPEG, PNG or WEBP/);
});

test("keeps the crop window covering the circle", () => {
  expect(clampPhotoOffset(80, 280, 280)).toBe(0);
  expect(clampPhotoOffset(40, 360, 280)).toBe(40);
  expect(clampPhotoOffset(-90, 360, 280)).toBe(-40);
});
