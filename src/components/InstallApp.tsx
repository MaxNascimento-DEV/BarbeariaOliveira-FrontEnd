import { useEffect, useState } from 'react'
import { Check, Copy, Download, EllipsisVertical, Plus, Share, Smartphone, SquarePlus } from 'lucide-react'
import { cn } from '../lib/cn'
import {
  canPromptInstall,
  detectPlatform,
  isStandalone,
  onInstallChange,
  promptInstall,
  wasInstalledNow,
  type Platform,
} from '../lib/install'

interface Props {
  /** `cliente` = site de agendamento, `painel` = área do admin e barbeiros */
  app: 'cliente' | 'painel'
  /** `light` sobre fundo claro (tela de sucesso), `dark` sobre fundo escuro (login do painel) */
  tone?: 'light' | 'dark'
  className?: string
}

const TEXTOS = {
  cliente: {
    titulo: 'Salve a barbearia no seu celular',
    sub: 'Agende em 1 toque pelo ícone na tela inicial, como um app. Sem baixar nada.',
  },
  painel: {
    titulo: 'Instale o painel no celular',
    sub: 'Abra a agenda direto pelo ícone ADMIN na tela inicial, como um app.',
  },
}

function Passo({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-night">{n}</span>
      <span className="pt-0.5">{children}</span>
    </li>
  )
}

const ic = 'mx-0.5 inline h-4 w-4 -translate-y-px align-middle'

function Passos({ platform, app }: { platform: Platform; app: Props['app'] }) {
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopiado(true)
    } catch {
      /* sem permissão para copiar: a pessoa copia da barra de endereço */
    }
  }

  if (platform === 'ios-inapp' || platform === 'android-inapp') {
    const nav = platform === 'ios-inapp' ? 'Safari' : 'Chrome'
    return (
      <div className="space-y-3">
        <p>Este navegador não deixa salvar na tela inicial. Abra o site no <b>{nav}</b>:</p>
        <ol className="space-y-2.5">
          <Passo n={1}>Copie o link do site.</Passo>
          <Passo n={2}>Abra o {nav}, cole na barra de endereço e siga o passo a passo por lá.</Passo>
        </ol>
        <button type="button" onClick={copiar} className="inline-flex h-9 items-center gap-2 rounded-md bg-night px-3 text-xs font-bold text-brand">
          {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copiado ? 'Link copiado' : 'Copiar link'}
        </button>
      </div>
    )
  }

  const final =
    app === 'painel' ? (
      <p className="text-xs opacity-70">Faça isso aqui na tela do painel, para o ícone abrir direto no login.</p>
    ) : null

  if (platform === 'ios-safari' || platform === 'ios-chrome') {
    return (
      <div className="space-y-3">
        <ol className="space-y-2.5">
          {platform === 'ios-safari' ? (
            <Passo n={1}>
              Toque em <b>Compartilhar</b> <Share className={ic} /> na barra de baixo do Safari.
            </Passo>
          ) : (
            <Passo n={1}>
              Toque em <b>Compartilhar</b> <Share className={ic} /> no topo, ao lado do endereço do site.
            </Passo>
          )}
          <Passo n={2}>
            Toque em <b>Adicionar à Tela de Início</b> <SquarePlus className={ic} />. Se não aparecer, toque em <b>Ver mais</b>.
          </Passo>
          <Passo n={3}>
            Deixe <b>Abrir como app web</b> ligado e toque em <b>Adicionar</b>.
          </Passo>
        </ol>
        {final}
      </div>
    )
  }

  // Android sem a janela automática (ou já dispensada): pelo menu do Chrome
  return (
    <div className="space-y-3">
      <ol className="space-y-2.5">
        <Passo n={1}>
          Toque no menu <EllipsisVertical className={ic} /> no canto de cima do Chrome.
        </Passo>
        <Passo n={2}>
          Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b> <Plus className={ic} />.
        </Passo>
        <Passo n={3}>
          Confirme em <b>Instalar</b>.
        </Passo>
      </ol>
      {final}
    </div>
  )
}

export function InstallApp({ app, tone = 'light', className }: Props) {
  const [platform] = useState<Platform>(() => detectPlatform())
  const [podeInstalar, setPodeInstalar] = useState(canPromptInstall)
  const [instalado, setInstalado] = useState(() => isStandalone() || wasInstalledNow())
  const [aberto, setAberto] = useState(false)

  useEffect(
    () =>
      onInstallChange(() => {
        setPodeInstalar(canPromptInstall())
        setInstalado(isStandalone() || wasInstalledNow())
      }),
    [],
  )

  // Já aberto pelo ícone: nada a oferecer. No computador só aparece se o navegador permitir instalar.
  if (isStandalone()) return null
  if (platform === 'desktop' && !podeInstalar && !instalado) return null

  const instalar = async () => {
    if (podeInstalar) {
      const r = await promptInstall()
      if (r === 'accepted') setInstalado(true)
      else if (r === 'unavailable') setAberto(true)
      return
    }
    setAberto((v) => !v)
  }

  const dark = tone === 'dark'
  const ios = platform.startsWith('ios')
  const rotulo = podeInstalar ? 'Instalar app' : ios ? 'Adicionar à Tela de Início' : 'Ver como instalar'
  const t = TEXTOS[app]

  return (
    <div
      className={cn(
        'mx-auto max-w-sm rounded-lg border p-4 text-left',
        dark ? 'border-paper/10 bg-surface/70 text-paper' : 'border-night/10 bg-white text-night',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <Smartphone className={cn('mt-0.5 h-5 w-5 shrink-0', dark ? 'text-brand' : 'text-brand-dark')} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t.titulo}</p>
          <p className={cn('mt-0.5 text-xs', dark ? 'text-paper/60' : 'text-ink/60')}>{t.sub}</p>

          {instalado ? (
            <p className={cn('mt-3 inline-flex items-center gap-1.5 text-sm font-semibold', dark ? 'text-brand' : 'text-brand-dark')}>
              <Check className="h-4 w-4" /> Pronto! Procure o ícone na tela inicial.
            </p>
          ) : (
            <button
              type="button"
              onClick={instalar}
              aria-expanded={podeInstalar ? undefined : aberto}
              className={cn(
                'mt-3 inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-bold transition',
                dark ? 'bg-brand text-night hover:brightness-105' : 'bg-night text-brand hover:bg-surface',
              )}
            >
              {ios ? <SquarePlus className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              {rotulo}
            </button>
          )}

          {aberto && !instalado && (
            <div className={cn('mt-4 border-t pt-4 text-sm leading-relaxed', dark ? 'border-paper/10' : 'border-night/10')}>
              <Passos platform={platform} app={app} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
