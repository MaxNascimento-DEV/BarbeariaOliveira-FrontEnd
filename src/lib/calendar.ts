/**
 * "Adicionar à minha agenda": cria o compromisso no calendário do celular do cliente,
 * com alertas 2 horas antes e 30 minutos antes. Quem dispara o lembrete é o próprio celular.
 *
 * - iPhone/Mac: arquivo .ics (abre direto no app Calendário, com os dois alertas).
 * - Android/outros: link do Google Agenda (usa os alertas padrão da agenda do cliente)
 *   e, como alternativa, o mesmo .ics.
 */

export interface CalendarEvent {
  title: string
  /** Nome do serviço, usado no texto do lembrete ("O seu Corte é daqui a...") */
  service?: string
  /** Data do agendamento, YYYY-MM-DD (horário da barbearia) */
  date: string
  /** Hora de início, HH:mm (horário da barbearia) */
  time: string
  durationMinutes: number
  location: string
  description: string
}

/**
 * Fuso da barbearia (America/Recife): UTC-3 o ano todo, sem horário de verão.
 * Se a barbearia mudar de estado, ajuste aqui (e o fuso-horario do backend).
 */
const BARBERSHOP_UTC_OFFSET = '-03:00'

function startEnd(ev: CalendarEvent) {
  const start = new Date(`${ev.date}T${ev.time}:00${BARBERSHOP_UTC_OFFSET}`)
  const end = new Date(start.getTime() + ev.durationMinutes * 60_000)
  return { start, end }
}

/** 2026-12-16T14:00:00.000Z → 20261216T140000Z */
const toUtcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Escapa texto no formato iCalendar (RFC 5545). */
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

export function buildIcs(ev: CalendarEvent): string {
  const { start, end } = startEnd(ev)
  const uid = `${start.getTime()}-${Math.random().toString(36).slice(2)}@barbeariaoliveira`
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Barbearia Oliveira//Agendamento//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toUtcStamp(new Date())}`,
    `DTSTART:${toUtcStamp(start)}`,
    `DTEND:${toUtcStamp(end)}`,
    `SUMMARY:${icsText(ev.title)}`,
    `DESCRIPTION:${icsText(ev.description)}`,
    `LOCATION:${icsText(ev.location)}`,
    // Lembrete 2 horas antes
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(`O seu ${ev.service ?? ev.title} é daqui a 2 horas`)}`,
    'TRIGGER:-PT2H',
    'END:VALARM',
    // Lembrete 30 minutos antes
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(`O seu ${ev.service ?? ev.title} é daqui a 30 minutos`)}`,
    'TRIGGER:-PT30M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

export function googleCalendarUrl(ev: CalendarEvent): string {
  const { start, end } = startEnd(ev)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${toUtcStamp(start)}/${toUtcStamp(end)}`,
    details: ev.description,
    location: ev.location,
    ctz: 'America/Recife',
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

/**
 * Android: abre o app de agenda PADRÃO do celular (Xiaomi Agenda, Google Agenda,
 * Samsung Calendar...) com o evento preenchido, via "intent" do Chrome.
 * Se nenhum app de agenda responder, o Chrome abre o fallback (Google Agenda na web).
 * Obs.: o Android não aceita lembretes por esse caminho; vale o alerta padrão da agenda.
 */
export function androidCalendarIntent(ev: CalendarEvent, fallbackUrl: string): string {
  const { start, end } = startEnd(ev)
  const extra = (v: string) => encodeURIComponent(v)
  return (
    'intent:#Intent;' +
    'action=android.intent.action.INSERT;' +
    'type=vnd.android.cursor.dir/event;' +
    `S.title=${extra(ev.title)};` +
    `S.description=${extra(ev.description)};` +
    `S.eventLocation=${extra(ev.location)};` +
    `l.beginTime=${start.getTime()};` +
    `l.endTime=${end.getTime()};` +
    `S.browser_fallback_url=${extra(fallbackUrl)};` +
    'end'
  )
}

/** iPhone, iPad (inclusive iPadOS que se identifica como Mac) e Mac. */
export function isAppleDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod|Macintosh/i.test(ua)
}

export function isAndroid(): boolean {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
}

/** Abre/baixa o .ics. No iPhone, o Safari mostra a tela "Adicionar ao Calendário". */
export function openIcs(ev: CalendarEvent, filename = 'agendamento-barbearia.ics') {
  const content = buildIcs(ev)
  if (isAppleDevice() && /Mobile|iPhone|iPad/i.test(navigator.userAgent)) {
    // iOS: navegar para um data: URL abre a prévia do evento no Calendário
    window.location.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(content)}`
    return
  }
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
