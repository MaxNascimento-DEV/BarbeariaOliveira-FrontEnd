import { ApiError, api } from './api'

/**
 * Lembretes por notificação do site (Web Push).
 * Funciona no Chrome do Android e no computador. No iPhone, só com o site
 * adicionado à Tela de Início (por isso o botão nem aparece no Safari comum).
 * Exige HTTPS (ou localhost).
 */

export type PushState = 'unsupported' | 'idle' | 'working' | 'enabled' | 'denied' | 'error'

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

/** A chave VAPID chega em base64url; o navegador quer bytes. */
function base64UrlToBytes(base64: string): Uint8Array {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export async function remindersAvailable(): Promise<boolean> {
  if (!isPushSupported()) return false
  try {
    const cfg = await api<{ habilitado: boolean; chavePublica: string | null }>('GET', '/api/public/lembretes/configuracao')
    return !!cfg.habilitado && !!cfg.chavePublica
  } catch {
    return false
  }
}

/**
 * Pede permissão, inscreve o navegador e manda a inscrição para a API.
 * @param reminderPath caminho devolvido pela API no agendamento (lembretePath)
 */
export async function enableReminders(reminderPath: string): Promise<'enabled' | 'denied'> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return 'denied'

  const cfg = await api<{ habilitado: boolean; chavePublica: string | null }>('GET', '/api/public/lembretes/configuracao')
  if (!cfg.habilitado || !cfg.chavePublica) throw new ApiError(409, 'Lembretes desativados no momento.')

  const registration = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready

  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(cfg.chavePublica) as BufferSource,
    })
  }

  await api('POST', reminderPath, subscription.toJSON())
  return 'enabled'
}
