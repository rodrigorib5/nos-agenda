import { SecaoSenha } from '../componentes/SecaoSenha'
import { Bell, Check, Copy, EllipsisVertical, LogOut, Pencil, Share, Smartphone } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Casca, SinalSincronia } from '../componentes/Casca'
import { Interruptor } from '../componentes/EditorEvento'
import { SecaoGoogle } from '../componentes/SecaoGoogle'
import { Selo } from '../componentes/Selo'
import { banco, limparTudo } from '../lib/banco'
import { useSincronia, type Pessoas } from '../lib/ganchos'
import { desligarPush, ehIOS, estadoPush, instalado, ligarPush, type EstadoPush } from '../lib/push'
import { desligarTempoReal, puxarLar } from '../lib/sincronia'
import { supabase } from '../lib/supabase'

interface Props {
  pessoas: Pessoas
  email: string | undefined
  onPushMudou: (ligado: boolean) => void
}

const ENDERECO = new URL(import.meta.env.BASE_URL, location.origin).href

export function Nos({ pessoas, email, onPushMudou }: Props) {
  const lar = useLiveQuery(() => banco.lar.toArray(), [])?.[0]
  const sinc = useSincronia()
  const [push, setPush] = useState<EstadoPush | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [editando, setEditando] = useState(false)
  const [nome, setNome] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    void estadoPush().then(setPush)
  }, [])

  async function alternarPush(v: boolean) {
    setOcupado(true)
    setErro('')
    try {
      const e = v ? await ligarPush() : await desligarPush()
      setPush(e)
      onPushMudou(e === 'ligado')
    } catch (err) {
      console.error(err)
      setErro('Não deu para ativar agora. Verifique a internet e tente de novo.')
    } finally {
      setOcupado(false)
    }
  }

  async function salvarNome() {
    const n = nome.trim()
    if (!n || !pessoas.eu) return setEditando(false)
    const { error } = await supabase.from('members').update({ display_name: n }).eq('user_id', pessoas.eu.user_id)
    if (error) setErro('Não deu para salvar o nome sem internet.')
    else await puxarLar()
    setEditando(false)
  }

  async function convidar() {
    if (!lar) return
    const texto = `Vamos usar o Nós para nossa agenda? Abra ${ENDERECO} e entre com o código ${lar.invite_code}`
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Nós', text: texto })
      } catch {
        /* cancelado */
      }
    } else {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    }
  }

  async function sair() {
    await desligarPush().catch(() => {})
    desligarTempoReal()
    await limparTudo()
    await supabase.auth.signOut()
  }

  return (
    <>
      <Casca>
        <div className="flex items-center justify-between pt-2">
          <h1 className="text-[26px] leading-none font-extrabold">Nós</h1>
          <SinalSincronia />
        </div>
        <div className="mt-5 flex flex-col gap-2">
          {pessoas.eu && (
            <div className="flex items-center gap-3 rounded-[10px] bg-garrafa-2 p-3">
              <Selo slot={pessoas.eu.slot} nome={pessoas.eu.display_name} tamanho={40} />
              {editando ? (
                <form
                  className="flex flex-1 gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void salvarNome()
                  }}
                >
                  <label htmlFor="meu-nome" className="sr-only">
                    Seu nome
                  </label>
                  <input
                    id="meu-nome"
                    autoFocus
                    value={nome}
                    maxLength={40}
                    onChange={(e) => setNome(e.target.value)}
                    className="h-11 min-w-0 flex-1 rounded-[8px] border-0 bg-garrafa px-3 text-garrafa-tinta focus:outline-2 focus:outline-garrafa-tinta"
                  />
                  <button type="submit" className="grid h-11 w-11 place-items-center rounded-[8px] bg-garrafa-tinta text-garrafa" aria-label="Salvar nome">
                    <Check size={20} />
                  </button>
                </form>
              ) : (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[17px] font-bold">{pessoas.eu.display_name}</p>
                    <p className="truncate text-[13px] opacity-75">Você · {email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNome(pessoas.eu!.display_name)
                      setEditando(true)
                    }}
                    className="grid h-11 w-11 place-items-center rounded-full active:bg-garrafa"
                    aria-label="Mudar meu nome"
                  >
                    <Pencil size={18} />
                  </button>
                </>
              )}
            </div>
          )}
          {pessoas.outro ? (
            <div className="flex items-center gap-3 rounded-[10px] bg-garrafa-2 p-3">
              <Selo slot={pessoas.outro.slot} nome={pessoas.outro.display_name} tamanho={40} />
              <p className="text-[17px] font-bold">{pessoas.outro.display_name}</p>
            </div>
          ) : (
            <div className="rounded-[10px] border-2 border-dashed border-garrafa-tinta/35 p-4">
              <p className="text-[15px] font-semibold">Falta a outra pessoa entrar</p>
              <p className="mt-1 text-[14px] opacity-80">No celular dela ou dele: abra o app, entre com o próprio e-mail e digite este código:</p>
              <p className="condensado mt-3 text-[40px] leading-none font-extrabold tracking-[0.18em]" aria-label={lar ? `Código ${lar.invite_code.split('').join(' ')}` : 'Carregando código'}>
                {lar?.invite_code ?? '······'}
              </p>
              <button
                type="button"
                onClick={() => void convidar()}
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-garrafa-tinta text-[16px] font-bold text-garrafa"
              >
                {copiado ? <Check size={18} /> : typeof navigator.share === 'function' ? <Share size={18} /> : <Copy size={18} />}
                {copiado ? 'Convite copiado' : 'Enviar convite'}
              </button>
            </div>
          )}
        </div>
      </Casca>

      <main className="flex flex-col gap-6 px-4 pt-5 pb-8">
        <section aria-labelledby="t-notif">
          <h2 id="t-notif" className="mb-2 text-[13px] font-bold text-tinta-2">
            Lembretes
          </h2>
          <div className="rounded-[10px] border border-rejunte bg-placa p-4">
            <div className="flex items-center gap-3">
              <Bell size={22} className="shrink-0 text-ativo" aria-hidden="true" />
              <div className="flex-1">
                <p className="text-[16px] font-semibold">Notificações neste aparelho</p>
                <p className="text-[13px] text-tinta-2">
                  {push === 'ligado' && 'Você recebe os lembretes dos seus eventos e dos de vocês dois.'}
                  {push === 'desligado' && 'Ative para receber os lembretes dos eventos.'}
                  {push === 'bloqueado' && 'Bloqueadas. Libere nas configurações do navegador ou do celular para este site.'}
                  {push === 'instalar-primeiro' && 'No iPhone, primeiro adicione o Nós à tela de início (veja abaixo) e abra por lá.'}
                  {push === 'sem-suporte' && 'Este navegador não recebe notificações.'}
                </p>
              </div>
              {(push === 'ligado' || push === 'desligado') && (
                <Interruptor ligado={push === 'ligado'} onMudar={(v) => !ocupado && void alternarPush(v)} rotulo="Notificações" />
              )}
            </div>
            {erro && <p className="mt-3 text-[14px] font-semibold text-erro">{erro}</p>}
          </div>
        </section>

        <section aria-labelledby="t-senha">
          <h2 id="t-senha" className="mb-2 text-[13px] font-bold text-tinta-2">
            Senha
          </h2>
          <SecaoSenha />
        </section>

        <section aria-labelledby="t-google">
          <h2 id="t-google" className="mb-2 text-[13px] font-bold text-tinta-2">
            Google Agenda
          </h2>
          <SecaoGoogle nomeOutro={pessoas.outro?.display_name} />
        </section>

        {!instalado() && (
          <section aria-labelledby="t-inst">
            <h2 id="t-inst" className="mb-2 text-[13px] font-bold text-tinta-2">
              Ter o Nós na tela de início
            </h2>
            <div className="flex gap-3 rounded-[10px] border border-rejunte bg-placa p-4">
              <Smartphone size={22} className="shrink-0 text-ativo" aria-hidden="true" />
              <p className="text-[15px]">
                {ehIOS() ? (
                  <>
                    No Safari, toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.
                  </>
                ) : (
                  <>
                    No Chrome, abra o menu <EllipsisVertical size={15} className="inline align-[-2px]" aria-label="menu" /> e toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.
                  </>
                )}{' '}
                Assim ele abre como um app e funciona sem internet.
              </p>
            </div>
          </section>
        )}

        <section aria-labelledby="t-sinc">
          <h2 id="t-sinc" className="mb-2 text-[13px] font-bold text-tinta-2">
            Sincronização
          </h2>
          <p className="rounded-[10px] border border-rejunte bg-placa p-4 text-[15px]">
            {!sinc?.online
              ? 'Sem internet. Tudo o que vocês fizerem fica salvo no aparelho e vai sozinho quando a conexão voltar.'
              : sinc.pendentes
                ? `Enviando ${sinc.pendentes} ${sinc.pendentes === 1 ? 'alteração' : 'alterações'}…`
                : 'Tudo em dia nos dois aparelhos.'}
            {sinc?.ultimoErro && sinc.online && <span className="mt-2 block text-[14px] font-semibold text-erro">{sinc.ultimoErro}</span>}
          </p>
        </section>

        <button
          type="button"
          onClick={() => void sair()}
          className="flex h-12 items-center justify-center gap-2 rounded-[10px] border border-rejunte text-[16px] font-semibold text-tinta-2 active:bg-placa"
        >
          <LogOut size={18} aria-hidden="true" /> Sair deste aparelho
        </button>
      </main>
    </>
  )
}
