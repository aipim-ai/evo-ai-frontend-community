export const ROLE_KEYS = {
  SUPER_ADMIN: 'super_admin',
  ACCOUNT_OWNER: 'account_owner',
  ADMINISTRATOR: 'administrator',
  AGENT: 'agent',
} as const;

export const ADMIN_ROLE_KEYS = [
  ROLE_KEYS.SUPER_ADMIN,
  ROLE_KEYS.ACCOUNT_OWNER,
  ROLE_KEYS.ADMINISTRATOR,
] as const;

export const ALL_ROLE_KEYS = Object.values(ROLE_KEYS);

export type RoleKey = (typeof ROLE_KEYS)[keyof typeof ROLE_KEYS];

export const isAdminRole = (key: string): boolean =>
  (ADMIN_ROLE_KEYS as readonly string[]).includes(key);

// Who sees the team's contact updates of the day (Contacts > Updates). Mirrors
// User#account_owner? in the CRM, which guards GET /contacts/updates.
export const CONTACT_UPDATES_ROLE_KEYS = [ROLE_KEYS.SUPER_ADMIN, ROLE_KEYS.ACCOUNT_OWNER] as const;

export const canSeeContactUpdates = (key?: string | null): boolean =>
  !!key && (CONTACT_UPDATES_ROLE_KEYS as readonly string[]).includes(key);

// Who sees the Dashboard (menu item and /dashboard route): everyone but agents.
export const DASHBOARD_ROLE_KEYS = ADMIN_ROLE_KEYS;

export const canSeeDashboard = (key?: string | null): boolean =>
  !!key && (DASHBOARD_ROLE_KEYS as readonly string[]).includes(key);
