import { Check, Copy, RefreshCw, Unlink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { puxarExternos } from '../lib/sincronia'
import { supabase } from '../lib/supabase'
import type { Integracao } from '../lib/tipos'
import { Interruptor } from './EditorEvento'

const URL_BASE = import.meta.env.VITE_SUPABASE_URL as string
const campo =
  'h-12 w-full min-w-0 rounded-[10px] border border-rejunte bg-chao px-3 text-[15px] placeholder:text-tinta-2/70 focus:border-ativo focus:outline-none'
const botao = 'flex h-11 items-center justify-center gap-2 rounded-[10px] px-4 text-[15px] font-bold'

function quando(iso: string | null) {
  if (!iso) return ''
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }).format(new Date(iso))
}

export function SecaoGoogle({ nomeOutro }: { nomeOutro: string | undefined }) {
  const [integ, setInteg] = useState<Integracao | null>(null)
  const [erroCarga, setErroCarga] = useState(false)
  const [url, setUrl] = useState('')
  const [mostrar, setMostrar] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [msg, setMsg] = useState('')
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    supabase.rpc('minha_integracao').then(({ data, error }) => {
      if (error || !data) return setErroCarga(true)
      setInteg(data as Integracao)
      setMostrar((data as Integracao).mostrar_titulos)
    })
  }, [])

  if (erroCarga) return <p className="rounded-[10px] border border-rejunte bg-placa p-4 text-[15px] text-tinta-2">Conecte-se à internet para configurar o Google Agenda.</p>
  if (!integ) return <div className="h-40 animate-pulse rounded-[10px] bg-placa" aria-label="Carregando" />

  const link = `${URL_BASE}/functions/v1/agenda-ics?t=${integ.ics_token}`

  async function copiar() {
    await navigator.clipboard.writeText(link)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  async function trocarLink() {
    if (!confirm('Gerar um link novo? O link antigo para de funcionar e precisará ser adicionado de novo no Google Agenda.')) return
    const { data } = await supabase.rpc('trocar_link_ical')
    if (data) setInteg({ ...integ!, ics_token: data as string })
  }

  async function importar(i: Integracao) {
    const { data, error } = await supabase.functions.invoke('importar-google')
    await puxarExternos().catch(() => {})
    const { data: atual } = await supabase.rpc('minha_integracao')
    setInteg((atual as Integracao) ?? i)
    if (error) setMsg('Não deu para buscar agora. Tentaremos de novo em 15 minutos.')
    else if (data && !data.ok) setMsg(data.erro)
    else setMsg('')
  }

  async function conectar() {
    const u = url.trim().replace(/^webcal:/i, 'https:')
    if (!/^https:\/\//i.test(u) || !/(\.ics(\?|$)|\/ical\/)/i.test(u)) {
      setMsg('Esse não parece o endereço iCal. Ele começa com https://calendar.google.com/calendar/ical/ e termina com .ics')
      return
    }
    setOcupado(true)
    setMsg('')
    const { error } = await supabase.from('integracoes').update({ google_url: u, mostrar_titulos: mostrar }).eq('user_id', integ!.user_id)
    if (error) setMsg('Não deu para salvar. Verifique a internet.')
    else {
      setUrl('')
      await importar({ ...integ!, google_url: u })
    }
    setOcupado(false)
  }

  async function desconectar() {
    setOcupado(true)
    await supabase.from('integracoes').update({ google_url: null, importado_em: null, importados: null, erro: null }).eq('user_id', integ!.user_id)
    await importar({ ...integ!, google_url: null })
    setOcupado(false)
  }

  async function mudarMostrar(v: boolean) {
    setMostrar(v)
    await supabase.from('integracoes').update({ mostrar_titulos: v }).eq('user_id', integ!.user_id)
    if (integ!.google_url) {
      setOcupado(true)
      await importar({ ...integ!, mostrar_titulos: v })
      setOcupado(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-[10px] border border-rejunte bg-placa p-4">
        <p className="text-[16px] font-semibold">Ver o Nós dentro do Google Agenda</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[14px] text-tinta-2">
          <li>Copie o link abaixo.</li>
          <li>
            No computador, abra <strong className="text-tinta">calendar.google.com</strong>, clique no <strong className="text-tinta">+</strong> ao lado de
            “Outras agendas” e escolha <strong className="text-tinta">Do URL</strong>.
          </li>
          <li>Cole o link e confirme. A agenda “Nós” aparece também no app do Google no celular.</li>
        </ol>
        <div className="mt-3 flex gap-2">
          <input readOnly value={link} aria-label="Link da agenda Nós" className={`${campo} text-[13px] text-tinta-2`} onFocus={(e) => e.target.select()} />
          <button type="button" onClick={() => void copiar()} className={`${botao} shrink-0 bg-acao text-garrafa-tinta`}>
            {copiado ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            {copiado ? 'Copiado' : 'Copiar'}
          </button>
        </div>
        <p className="mt-2 text-[13px] text-tinta-2">
          O Google atualiza agendas por link a cada algumas horas, então mudanças podem demorar para aparecer lá. Este link é secreto: quem tiver ele vê a agenda.{' '}
          <button type="button" onClick={() => void trocarLink()} className="font-bold text-ativo underline underline-offset-2">
            Gerar link novo
          </button>
        </p>
      </div>

      <div className="rounded-[10px] border border-rejunte bg-placa p-4">
        <p className="text-[16px] font-semibold">Trazer minha agenda Google para o Nós</p>
        {integ.google_url ? (
          <>
            <p className="mt-1 text-[14px] text-tinta-2" role="status">
              {integ.erro ? (
                <span className="font-semibold text-erro">{integ.erro}</span>
              ) : (
                <>
                  Conectada. {integ.importados ?? 0} {integ.importados === 1 ? 'evento' : 'eventos'}
                  {integ.importado_em && <>, atualizada em {quando(integ.importado_em)}</>}. Busca de novo a cada 15 minutos.
                </>
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={ocupado} onClick={() => void importar(integ)} className={`${botao} border border-rejunte disabled:opacity-50`}>
                <RefreshCw size={16} aria-hidden="true" className={ocupado ? 'animate-spin' : ''} /> Atualizar agora
              </button>
              <button type="button" disabled={ocupado} onClick={() => void desconectar()} className={`${botao} border border-rejunte text-erro disabled:opacity-50`}>
                <Unlink size={16} aria-hidden="true" /> Desconectar
              </button>
            </div>
          </>
        ) : (
          <>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-[14px] text-tinta-2">
              <li>
                No computador, abra o Google Agenda, vá em <strong className="text-tinta">Configurações</strong> e clique na sua agenda.
              </li>
              <li>
                Em <strong className="text-tinta">Integrar agenda</strong>, copie o <strong className="text-tinta">Endereço secreto no formato iCal</strong>.
              </li>
              <li>Cole aqui. Os eventos aparecem no Nós com a sua cor, só para ver.</li>
            </ol>
            <form
              className="mt-3 flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void conectar()
              }}
            >
              <label htmlFor="google-url" className="sr-only">
                Endereço secreto no formato iCal
              </label>
              <input
                id="google-url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value)
                  setMsg('')
                }}
                placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"
                inputMode="url"
                autoComplete="off"
                className={campo}
              />
              <button type="submit" disabled={ocupado || !url.trim()} className={`${botao} h-12 bg-acao text-garrafa-tinta disabled:opacity-50`}>
                {ocupado ? 'Conectando…' : 'Conectar'}
              </button>
            </form>
          </>
        )}
        <label className="mt-4 flex items-center justify-between gap-3">
          <span className="text-[14px]">
            <span className="block font-semibold">Mostrar os títulos{nomeOutro ? ` para ${nomeOutro}` : ''}</span>
            <span className="block text-tinta-2">Desligado, aparece só “Ocupado” no horário.</span>
          </span>
          <Interruptor ligado={mostrar} onMudar={(v) => void mudarMostrar(v)} rotulo="Mostrar os títulos" />
        </label>
        {msg && (
          <p role="alert" className="mt-3 text-[14px] font-semibold text-erro">
            {msg}
          </p>
        )}
      </div>
    </div>
  )
}
