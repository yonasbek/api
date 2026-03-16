import { SetMetadata } from '@nestjs/common';

export const REQUIRE_PERMISSIONS_KEY = 'require_permissions';

/**
 * Require at least one of the given permission names (from role.permissions).
 * Use with PermissionsGuard.
 */
export const RequirePermissions = (...permissionNames: string[]) =>
  SetMetadata(REQUIRE_PERMISSIONS_KEY, permissionNames);
