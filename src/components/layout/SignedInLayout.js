import React from "react";
import { getAccessToken, getRole } from "../../services/api";
import PublicHeader from "./PublicHeader";
import VolunteerLayout from "./VolunteerLayout";
import OrganizationLayout from "./OrganizationLayout";

export default function SignedInLayout({
  activeItem = "",
  fullWidth = false,
  publicPage = false,
  children,
}) {
  const token = getAccessToken();
  const role = getRole();

  if (!token) {
    if (!publicPage) return children;
    return (
      <div className="min-h-screen bg-[#FAFAFA] font-sans">
        <PublicHeader />
        <div className="pt-24">{children}</div>
      </div>
    );
  }

  if (role === "enabler") {
    return (
      <OrganizationLayout activeItem={activeItem} fullWidth={fullWidth}>
        {children}
      </OrganizationLayout>
    );
  }

  return (
    <VolunteerLayout activeItem={activeItem} fullWidth={fullWidth}>
      {children}
    </VolunteerLayout>
  );
}
