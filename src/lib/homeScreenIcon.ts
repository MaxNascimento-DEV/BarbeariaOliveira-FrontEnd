/**
 * Ícone de "Adicionar à Tela de Início": o site do cliente e o painel admin
 * viram dois "apps" diferentes no celular. Nas rotas /admin trocamos o
 * manifest (Android) e o apple-touch-icon (iPhone) pelos do painel.
 * O index.html faz a mesma troca no carregamento; aqui cobrimos a navegação
 * dentro do site (ex.: entrar no /admin a partir da página inicial).
 */
const CLIENTE = {
  manifest: '/manifest.webmanifest',
  appleIcon: '/icons/apple-touch-icon.png',
  appleTitle: 'Oliveira',
}

const ADMIN = {
  manifest: '/manifest-admin.webmanifest',
  appleIcon: '/icons/admin-apple-touch-icon.png',
  appleTitle: 'Oliveira ADM',
}

function setAttr(selector: string, attr: string, value: string) {
  const el = document.querySelector(selector)
  if (el && el.getAttribute(attr) !== value) el.setAttribute(attr, value)
}

export function applyHomeScreenIcon(pathname: string) {
  const cfg = pathname === '/admin' || pathname.startsWith('/admin/') ? ADMIN : CLIENTE
  setAttr('link[rel="manifest"]', 'href', cfg.manifest)
  setAttr('link[rel="apple-touch-icon"]', 'href', cfg.appleIcon)
  setAttr('meta[name="apple-mobile-web-app-title"]', 'content', cfg.appleTitle)
}
