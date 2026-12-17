import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BellRing, CalendarPlus, Check, Loader2, MessageCircle } from 'lucide-react'
import { BookingSummary } from './BookingSummary'
import type { Barber, Service } from '../../types'
import { CONTACT } from '../../data/mock'
import { enableReminders, isPushSupported, remindersAvailable, type PushState } from '../../lib/push'
import { googleCalendarUrl, isAndroid, isAppleDevice, openIcs, type CalendarEvent } from '../../lib/calendar'
import { InstallApp } from '../InstallApp'

interface Props {
  clientName: string
  summary: { service?: Service; barber?: Barber; date: string | null; time: string | null }
  /** Link wa.me gerado pelo backend com a mensagem do agendamento. */
  whatsappUrl?: string | null
  /** Link do .ics na API, com os lembretes. */
  calendarUrl?: string | null
  /** Caminho da API para ativar lembretes por notificação do site. */
  reminderPath?: string | null
}

function AnimatedCheck() {
  return (
    <div className="relative mx-auto h-24 w-24">
      <motion.span
        className="absolute inset-0 rounded-full bg-brand/25"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.6, 1.35, 1.2], opacity: [0, 0.6, 0] }}
        transition={{ duration: 1.4, delay: 0.5, ease: 'easeOut' }}
      />
      <svg viewBox="0 0 96 96" className="relative h-24 w-24">
        <motion.circle
          cx="48"
          cy="48"
          r="44"
          fill="#0F0F0F"
          stroke="#5DD62C"
          strokeWidth="2"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          style={{ originX: '50%', originY: '50%' }}
        />
        <motion.path
          d="M30 49 L43 62 L67 36"
          fill="none"
          stroke="#5DD62C"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, delay: 0.35, ease: 'easeOut' }}
        />
      </svg>
    </div>
  )
}

/**
 * "Adicionar à minha agenda": um botão só, que identifica o celular e abre a agenda certa.
 * O .ics do iPhone vem da API porque os navegadores do iPhone bloqueiam o arquivo gerado no site.
 */
function AddToCalendar({ summary, calendarUrl }: { summary: Props['summary']; calendarUrl?: string | null }) {
  const { service, barber, date, time } = summary
  if (!service || !date || !time) return null

  const event: CalendarEvent = {
    title: `${service.name} · Barbearia Oliveira`,
    service: service.name,
    date,
    time,
    durationMinutes: service.duration,
    location: CONTACT.address,
    description:
      `${service.name}${barber ? ` com ${barber.name}` : ''}.\n` +
      `Para remarcar ou cancelar, fale com a barbearia: ${CONTACT.phone}`,
  }

  const google = googleCalendarUrl(event)
  const apple = isAppleDevice()
  const android = isAndroid()

  // Um botão só, que escolhe o caminho pelo celular:
  // iPhone  → .ics da API: abre o Calendário do iPhone (lembretes 2h e 30 min antes)
  // Android e computador → Google Agenda. No Android, site nenhum consegue abrir o app de
  //   agenda do fabricante (Xiaomi, por exemplo); o evento vai para a conta Google e aparece
  //   na agenda do celular quando ela está sincronizada com o Google.
  const primaryHref = apple && calendarUrl ? calendarUrl : google
  const opensNewTab = primaryHref === google
  const btn =
    'inline-flex h-12 items-center justify-center gap-2 rounded-md border border-night/15 bg-white px-6 text-sm font-bold text-night shadow-soft transition hover:bg-mint focus:outline-none focus-visible:ring-2 focus-visible:ring-night focus-visible:ring-offset-2'

  return (
    <div className="mt-3 flex flex-col items-center gap-2">
      {apple && !calendarUrl ? (
        // Sem link da API (versão antiga): gera o arquivo no navegador
        <button type="button" onClick={() => openIcs(event)} className={btn}>
          <CalendarPlus className="h-5 w-5" /> Adicionar à minha agenda
        </button>
      ) : (
        <a href={primaryHref} {...(opensNewTab ? { target: '_blank', rel: 'noreferrer' } : {})} className={btn}>
          <CalendarPlus className="h-5 w-5" /> Adicionar à minha agenda
        </a>
      )}
      <p className="text-xs text-ink/50">
        {apple ? (
          <>
            Com lembrete 2 horas antes e 30 minutos antes.{' '}
            <a href={google} target="_blank" rel="noreferrer" className="font-semibold text-brand-dark underline-offset-2 hover:underline">
              Não abriu? Usar Google Agenda
            </a>
          </>
        ) : (
          <>
            {android ? 'Salva na sua conta Google e aparece na agenda do celular.' : ''}
            {/* Arquivo .ics só no computador (Outlook); no celular, nada de download */}
            {!android && calendarUrl && (
              <a href={calendarUrl} className="font-semibold text-brand-dark underline-offset-2 hover:underline">
                Usa outra agenda? Baixar arquivo
              </a>
            )}
          </>
        )}
      </p>
    </div>
  )
}

/**
 * "Ativar lembretes": notificação do próprio site 2 horas antes e 30 minutos antes.
 * Aparece onde o navegador suporta (Chrome do Android, computador) e a API está com push ligado.
 */
function EnableReminders({ reminderPath }: { reminderPath?: string | null }) {
  const [state, setState] = useState<PushState>(isPushSupported() ? 'idle' : 'unsupported')
  const [available, setAvailable] = useState(false)

  useEffect(() => {
    if (!reminderPath || !isPushSupported()) return
    let alive = true
    remindersAvailable().then((ok) => alive && setAvailable(ok))
    // Se já deu permissão antes, mostra como ativado depois de reinscrever
    return () => {
      alive = false
    }
  }, [reminderPath])

  if (!reminderPath || state === 'unsupported' || !available) {
    // Só no teste local: explica por que o cartão de lembretes não apareceu
    if (!import.meta.env.DEV || !reminderPath) return null
    const motivo = !window.isSecureContext
      ? 'o site está em http pelo IP. No Chrome do celular, ative a flag "Insecure origins treated as secure" com este endereço.'
      : state === 'unsupported'
        ? 'este navegador não suporta notificações do site.'
        : 'a API está com PUSH_HABILITADO desligado ou sem chaves.'
    return (
      <p className="mx-auto mt-5 max-w-sm rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3 text-left text-xs text-amber-900">
        <strong>[teste local]</strong> Lembretes escondidos: {motivo}
      </p>
    )
  }

  const activate = async () => {
    setState('working')
    try {
      setState(await enableReminders(reminderPath))
    } catch {
      setState('error')
    }
  }

  return (
    <div className="mx-auto mt-5 max-w-sm rounded-lg border border-brand-dark/20 bg-mint/60 p-4 text-left">
      <div className="flex items-start gap-3">
        <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-brand-dark" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-night">Quer um lembrete no celular?</p>
          <p className="mt-0.5 text-xs text-ink/60">Avisamos 2 horas antes e 30 minutos antes. Sem baixar nada.</p>
          {state === 'enabled' ? (
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-dark">
              <Check className="h-4 w-4" /> Lembretes ativados
            </p>
          ) : state === 'denied' ? (
            <p className="mt-3 text-xs text-red-700">
              As notificações estão bloqueadas. Libere em Configurações do site (cadeado na barra de endereço) e tente de novo.
            </p>
          ) : (
            <button
              type="button"
              onClick={activate}
              disabled={state === 'working'}
              className="mt-3 inline-flex h-10 items-center gap-2 rounded-md bg-night px-4 text-sm font-bold text-brand transition hover:bg-surface disabled:opacity-60"
            >
              {state === 'working' ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellRing className="h-4 w-4" />}
              {state === 'error' ? 'Tentar de novo' : 'Ativar lembretes'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function StepSuccess({ clientName, summary, whatsappUrl, calendarUrl, reminderPath }: Props) {
  const firstName = clientName.trim().split(' ')[0]
  return (
    <div className="py-4 text-center">
      <AnimatedCheck />
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-brand-dark">Horário reservado</p>
        <h3 className="mt-2 font-display text-2xl font-semibold text-night sm:text-3xl">Até breve, {firstName}.</h3>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ink/60">
          {whatsappUrl
            ? 'Para garantir sua cadeira, envie o agendamento para a barbearia pelo WhatsApp. A confirmação é feita por lá — sem confirmação em até 20 minutos, o horário é liberado.'
            : 'Sua cadeira está reservada. A barbearia vai confirmar o seu horário em breve.'}
        </p>
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="mx-auto mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#25D366] px-6 text-sm font-bold text-night shadow-soft transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-night focus-visible:ring-offset-2"
          >
            <MessageCircle className="h-5 w-5" /> Enviar para a barbearia no WhatsApp
          </a>
        )}
        <AddToCalendar summary={summary} calendarUrl={calendarUrl} />
        <InstallApp app="cliente" className="mt-5" />
        <EnableReminders reminderPath={reminderPath} />
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="mt-7 text-left">
        <BookingSummary {...summary} tone="dark" />
      </motion.div>
    </div>
  )
}
