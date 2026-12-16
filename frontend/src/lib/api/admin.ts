import { createClient } from "./http";

/**
 * The dashboard's client. Its sign-in cookies are separate from the shop's and
 * are only ever sent to /api/admin/.
 */
export const adminHttp = createClient({
  refreshPath: "/admin/auth/refresh/",
  ownAnswers: /^\/admin\/auth\/(?!me|password)/,
});
