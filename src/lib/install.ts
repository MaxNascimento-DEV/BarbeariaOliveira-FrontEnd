/**
 * "Instalar app" / "Adicionar à Tela de Início".
 *
 * - Android e computador (Chrome/Edge): o navegador avisa que o site pode ser
 *   instalado com o evento `beforeinstallprompt`. Guardamos o evento e o botão
 *   abre a janela de instalação de verdade.
 * - iPhone: a Apple não deixa um site instalar sozinho. O botão mostra o passo a
 *   passo certo para o navegador que a pessoa está usando.
 *
 * O evento chega logo no carregamento, então `initInstallPrompt()` roda no main.tsx.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((fn) => fn())

export function initInstallPrompt() {
  if (typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // segura a mini-barra do Chrome; quem mostra é o nosso botão
    deferred = e as BeforeInstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    installed = true
    notify()
  })
  // O Chrome só oferece a instalação para sites com service worker registrado
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    })
  }
}

export function onInstallChange(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** Já está aberto pelo ícone da tela inicial? */
export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function wasInstalledNow() {
  return installed
}

export function canPromptInstall() {
  return deferred !== null
}

export type Platform = 'ios-safari' | 'ios-chrome' | 'ios-inapp' | 'android' | 'android-inapp' | 'desktop'

export function detectPlatform(): Platform {
  const ua = navigator.userAgent
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|TikTok|Snapchat/i.test(ua)
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (ios) {
    if (inApp) return 'ios-inapp'
    if (/CriOS/.test(ua)) return 'ios-chrome'
    if (/FxiOS|EdgiOS|OPiOS/.test(ua)) return 'ios-inapp' // só Safari e Chrome têm o atalho
    return 'ios-safari'
  }
  if (/Android/.test(ua)) return inApp || /; wv\)/.test(ua) ? 'android-inapp' : 'android'
  return 'desktop'
}

/** Abre a janela de instalação do navegador (Android/computador). */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const ev = deferred
  if (!ev) return 'unavailable'
  deferred = null // o evento só pode ser usado uma vez
  notify()
  await ev.prompt()
  const { outcome } = await ev.userChoice
  return outcome
}
