import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CookieConsent from "./CookieConsent";

jest.mock("../utils/cookieConsent", () => ({
  hasConsent: () => false,
  saveConsent: (value) => value,
}));

jest.mock("../utils/gtag", () => ({
  loadGtagScript: jest.fn(),
}));

test("cookie dialog shows Reject all next to Accept all", () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <CookieConsent />
    </MemoryRouter>
  );
  expect(screen.getByRole("button", { name: "Accept all" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reject all" })).toBeInTheDocument();
});
