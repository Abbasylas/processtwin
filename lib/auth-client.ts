import { createAuthClient } from "better-auth/react";
import {
  inferAdditionalFields,
  organizationClient,
} from "better-auth/client/plugins";
import type { auth } from "./auth";
import { accessControl, organizationRoles } from "./permissions";

export const authClient = createAuthClient({
  plugins: [
    organizationClient({ ac: accessControl, roles: organizationRoles }),
    inferAdditionalFields<typeof auth>(),
  ],
});
