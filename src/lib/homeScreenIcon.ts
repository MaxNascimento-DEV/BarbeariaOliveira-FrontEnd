import { isAdminPath } from './adminPath'

/**
 * Ícone de "Adicionar à Tela de Início": o site do cliente e o painel admin
 * viram dois "apps" diferentes no celular. Nas rotas /admin trocamos o
 * manifest (Android) e o apple-touch-icon (iPhone) pelos do painel.
 * O painel é servido pelo admin.html, que já vem com os ícones certos;
 * aqui só garantimos o mesmo resultado se a rota mudar dentro do site.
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
  const cfg = isAdminPath(pathname) ? ADMIN : CLIENTE
  setAttr('link[rel="manifest"]', 'href', cfg.manifest)
  setAttr('link[rel="apple-touch-icon"]', 'href', cfg.appleIcon)
  setAttr('meta[name="apple-mobile-web-app-title"]', 'content', cfg.appleTitle)
}
