import { userRoleLabel } from "./format";

describe("userRoleLabel", () => {
  it("shows the designation for supervisor-role logins", () => {
    expect(userRoleLabel({ role: "supervisor", designation: "site_manager" })).toBe("Site Manager");
    expect(userRoleLabel({ role: "supervisor", designation: "project_manager" })).toBe("Project Manager");
    expect(userRoleLabel({ role: "supervisor", designation: "supervisor" })).toBe("Supervisor");
  });

  it("falls back to the role when there is no designation", () => {
    expect(userRoleLabel({ role: "supervisor", designation: null })).toBe("Supervisor");
    expect(userRoleLabel({ role: "admin" })).toBe("Admin");
    expect(userRoleLabel(null)).toBe("-");
  });
});
