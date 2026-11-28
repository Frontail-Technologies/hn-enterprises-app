export type UserRole =
  | "super_admin"
  | "admin"
  | "supervisor"
  | "viewer";

export type StaffDesignation = "supervisor" | "site_manager" | "project_manager";

export type AuthUser = {
  id: string;
  name: string;
  username: string;
  email?: string | null;
  mobile?: string | null;
  role: UserRole;
  /** Job title of supervisor-role logins (null / missing for others or older servers). */
  designation?: StaffDesignation | null;
  status?: string;
  isActive?: boolean;
  lastLoginAt?: string | null;
};

export type AuthSession = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

export type LoginCredentials = {
  identifier: string;
  password: string;
};

