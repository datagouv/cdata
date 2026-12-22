export type Grant = { scope: string } & (
  | { role: string, permission?: never }
  | { permission: string, role?: never }
)

export type PermissionCatalogue = {
  roles: Record<string, string[]>
  scopes: Record<string, string[]>
  member_permissions: string[]
  key_permissions: string[]
  key_scopes: string[]
}

export type TokenOwner = 'platform' | 'organization' | 'personal'
