/**
 * Endereço do painel (dono e barbeiros). A proteção de verdade é o login.
 *
 * Para trocar o endereço, mude em 3 lugares:
 *  1. aqui (ADMIN_BASE)
 *  2. vercel.json (as duas regras que apontam para /admin.html)
 *  3. public/manifest-admin.webmanifest (id, start_url e scope)
 * Depois avise o dono para remover e adicionar de novo o ícone na tela inicial,
 * e atualize PAINEL_URL no Railway (links do Telegram).
 */
export const ADMIN_BASE = '/admin'

/** adminPath() → "/admin", adminPath('login') → "/admin/login" */
export function adminPath(sub = ''): string {
  return sub ? `${ADMIN_BASE}/${sub}` : ADMIN_BASE
}

export function isAdminPath(pathname: string): boolean {
  return pathname === ADMIN_BASE || pathname.startsWith(`${ADMIN_BASE}/`)
}
