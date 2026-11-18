// Public demo accounts for testing. These credentials are intentionally public;
// the accounts only ever touch synthetic demo data.
export const DEMO_PASSWORD = "FixForward#Demo2026";
export const DEMO_ACCOUNTS = {
  citizen: { email: "citizen.demo@fixforward.app", name: "Priya Raman (demo citizen)" },
  admin: { email: "admin.demo@fixforward.app", name: "Commissioner Office (demo admin)" },
  officer: { email: "officer.demo@fixforward.app", name: "Arun Kumar (demo officer)" },
} as const;
export type DemoRole = keyof typeof DEMO_ACCOUNTS;
