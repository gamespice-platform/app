/** The roles the site lets moderate (its `IsModRole`). The server still checks every call. */
const MOD_ROLES = new Set(['ADMIN', 'MODERATOR', 'DEVELOPER'])

export function isModRole(role: string | null | undefined): boolean {
    return role != null && MOD_ROLES.has(role)
}
