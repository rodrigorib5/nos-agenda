import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { BarraInferior, type Aba } from './componentes/BarraInferior'
import { DetalheExterno } from './componentes/DetalheExterno'
import { EditorEvento } from './componentes/EditorEvento'
import { Marca } from './componentes/Marca'
import { banco, lerMeta, gravarMeta } from './lib/banco'
import type { Oc } from './lib/agenda'
import { useEventos, useHoje, usePessoas, useSessao } from './lib/ganchos'
import { estadoPush } from './lib/push'
import { iniciarSincronia, ligarTempoReal, puxar } from './lib/sincronia'
import { configurado } from './lib/supabase'
import type { DiaChave } from './lib/tempo'
import type { Lista } from './lib/tipos'
import { Agenda } from './telas/Agenda'
import { BoasVindas } from './telas/BoasVindas'
import { Entrar } from './telas/Entrar'
import { Listas } from './telas/Listas'
import { Mes } from './telas/Mes'
import { Nos } from './telas/Nos'

function Abertura() {
  return (
    <div className="grid min-h-dvh place-items-center bg-garrafa" aria-busy="true" aria-label="Carregando">
      <Marca tamanho={56} />
    </div>
  )
}

function SemServidor() {
  return (
    <div className="pt-seguro flex min-h-dvh flex-col justify-center gap-4 bg-garrafa px-6 text-garrafa-tinta">
      <Marca tamanho={56} />
      <h1 className="text-[28px] font-extrabold">Quase pronto</h1>
      <p className="max-w-[34ch] text-[17px] opacity-85">O app já está no ar, mas o servidor ainda não foi conectado. Volte em alguns minutos.</p>
    </div>
  )
}

export default function App() {
  if (!configurado) return <SemServidor />
  return <AppConectado />
}

function AppConectado() {
  const sessao = useSessao()
  const meuId = sessao?.user.id
  const lar = useLiveQuery(() => banco.lar.toArray(), [])
  const verificado = useLiveQuery(() => lerMeta<string>('lar-verificado'), [])

  useEffect(() => {
    if (!meuId) return
    iniciarSincronia()
    void puxar().then(() => gravarMeta('lar-verificado', meuId))
  }, [meuId])

  useEffect(() => {
    if (lar?.[0]) ligarTempoReal(lar[0].id)
  }, [lar])

  if (sessao === undefined || lar === undefined) return <Abertura />
  if (!sessao) return <Entrar />
  if (!lar.length) {
    // ainda não sabemos se a pessoa já tem lar (primeira abertura, rede lenta)
    if (verificado !== meuId) return <Abertura />
    return <BoasVindas onPronto={() => {}} />
  }
  return <Principal meuId={sessao.user.id} email={sessao.user.email} />
}

/** Ao tocar numa notificação o app abre em ?dia=AAAA-MM-DD. */
function lerAbaDaUrl(): { aba: Aba; dia?: DiaChave } {
  const dia = new URLSearchParams(location.search).get('dia')
  return { aba: 'agenda', dia: dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : undefined }
}

function Principal({ meuId, email }: { meuId: string; email: string | undefined }) {
  const hoje = useHoje()
  const inicial = useRef(lerAbaDaUrl()).current
  const [aba, setAbaBruta] = useState<Aba>(inicial.aba)
  const [foco, setFoco] = useState<DiaChave>(inicial.dia ?? hoje)
  const [diaMes, setDiaMes] = useState<DiaChave>(hoje)
  const [lista, setLista] = useState<Lista>('compras')
  const [editor, setEditor] = useState<{ oc: Oc | null; dia: DiaChave } | null>(null)
  const [externo, setExterno] = useState<Oc | null>(null)
  const [pushLigado, setPushLigado] = useState(false)
  const campoLista = useRef<HTMLInputElement>(null)
  const eventos = useEventos()
  const pessoas = usePessoas(meuId)

  useEffect(() => {
    void estadoPush().then((e) => setPushLigado(e === 'ligado'))
    if (inicial.dia) history.replaceState(null, '', location.pathname)
  }, [inicial.dia])

  // a meia-noite passa com o app aberto: foco acompanha se estava em "hoje"
  const hojeAnterior = useRef(hoje)
  useEffect(() => {
    if (foco === hojeAnterior.current) setFoco(hoje)
    hojeAnterior.current = hoje
  }, [hoje, foco])

  function setAba(a: Aba) {
    setAbaBruta(a)
    window.scrollTo({ top: 0 })
  }

  function mais() {
    if (aba === 'listas') {
      campoLista.current?.focus()
      return
    }
    setEditor({ oc: null, dia: aba === 'mes' ? diaMes : foco })
  }

  if (!eventos || !pessoas) return <Abertura />

  const comum = {
    hoje,
    eventos,
    pessoas,
    meuId,
    onAbrir: (oc: Oc) => (oc.evento.externo ? setExterno(oc) : setEditor({ oc, dia: oc.dia })),
    onNovo: (d: DiaChave) => setEditor({ oc: null, dia: d }),
  }

  return (
    <div className="mx-auto min-h-dvh max-w-[560px] pb-[calc(84px+env(safe-area-inset-bottom))] sm:border-x sm:border-rejunte">
      {aba === 'agenda' && <Agenda {...comum} foco={foco} setFoco={setFoco} />}
      {aba === 'mes' && <Mes {...comum} selecionado={diaMes} setSelecionado={setDiaMes} />}
      {aba === 'listas' && <Listas lista={lista} setLista={setLista} campoRef={campoLista} />}
      {aba === 'nos' && <Nos pessoas={pessoas} email={email} onPushMudou={setPushLigado} />}

      <BarraInferior
        aba={aba}
        setAba={setAba}
        onMais={mais}
        rotuloMais={aba === 'listas' ? `Adicionar item em ${lista === 'compras' ? 'Compras' : 'Casa'}` : 'Novo evento'}
      />
      <EditorEvento
        aberta={!!editor}
        oc={editor?.oc ?? null}
        diaInicial={editor?.dia ?? hoje}
        eventos={eventos}
        pessoas={pessoas}
        notificacoesAtivas={pushLigado}
        onFechar={() => setEditor(null)}
      />
      <DetalheExterno oc={externo} hoje={hoje} pessoas={pessoas} onFechar={() => setExterno(null)} />
    </div>
  )
}
