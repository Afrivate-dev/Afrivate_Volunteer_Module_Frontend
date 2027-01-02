import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CookieConsent from "./CookieConsent";
import { loadGtagScript } from "../utils/gtag";
import { saveConsent } from "../utils/cookieConsent";

jest.mock("../utils/cookieConsent", () => ({
  hasConsent: () => false,
  saveConsent: jest.fn((value) => value),
}));

jest.mock("../utils/gtag", () => ({
  loadGtagScript: jest.fn(),
}));

beforeEach(() => {
  loadGtagScript.mockClear();
  saveConsent.mockClear();
});

test("cookie dialog shows Reject all next to Accept all", () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <CookieConsent />
    </MemoryRouter>
  );
  expect(screen.getByRole("button", { name: "Accept all" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reject all" })).toBeInTheDocument();
});

test("Reject all keeps analytics off", () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <CookieConsent />
    </MemoryRouter>
  );
  fireEvent.click(screen.getByRole("button", { name: "Reject all" }));
  expect(saveConsent).toHaveBeenCalledWith({
    necessary: true,
    analytics: false,
    preferences: false,
  });
  expect(loadGtagScript).not.toHaveBeenCalled();
});
