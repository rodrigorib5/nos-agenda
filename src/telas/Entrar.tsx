import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Marca } from '../componentes/Marca'
import { ENDERECO_APP, provedoresLigados, supabase } from '../lib/supabase'

const campo =
  'h-14 w-full rounded-[10px] border-0 bg-garrafa-2 px-4 text-[17px] text-garrafa-tinta placeholder:text-garrafa-tinta/80 focus:outline-2 focus:outline-garrafa-tinta'
const botao = 'h-14 w-full rounded-[10px] bg-garrafa-tinta text-[17px] font-bold text-garrafa transition-opacity disabled:opacity-50'

export function Entrar() {
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [etapa, setEtapa] = useState<'email' | 'codigo'>('email')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [google, setGoogle] = useState(false)

  useEffect(() => {
    void provedoresLigados().then((p) => setGoogle(p.google))
  }, [])

  async function entrarComGoogle() {
    setOcupado(true)
    setErro('')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: ENDERECO_APP } })
    if (error) {
      setOcupado(false)
      setErro(navigator.onLine ? 'Não deu para abrir o Google. Tente de novo.' : 'Sem internet. Para entrar pela primeira vez é preciso estar conectado.')
    }
  }

  async function pedirCodigo() {
    setOcupado(true)
    setErro('')
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo: ENDERECO_APP } })
    setOcupado(false)
    if (error) {
      setErro(
        error.status === 429
          ? 'Muitos pedidos seguidos. Espere alguns minutos e tente de novo.'
          : !navigator.onLine
            ? 'Sem internet. Para entrar pela primeira vez é preciso estar conectado.'
            : 'Não deu para enviar o código. Confira o e-mail e tente de novo.',
      )
      return
    }
    setEtapa('codigo')
  }

  async function confirmar(c = codigo) {
    if (c.length < 6) return
    setOcupado(true)
    setErro('')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: c, type: 'email' })
    setOcupado(false)
    if (error) {
      setErro('Código errado ou vencido. Confira o último e-mail ou peça outro código.')
      setCodigo('')
    }
  }

  return (
    <div className="pt-seguro pb-seguro flex min-h-dvh flex-col bg-garrafa px-6 text-garrafa-tinta">
      <div className="flex flex-1 flex-col justify-center py-10">
        <Marca tamanho={64} />
        <h1 className="condensado mt-6 text-[64px] leading-[0.9] font-extrabold tracking-[-0.03em]">Nós</h1>
        <p className="mt-3 max-w-[30ch] text-[18px] leading-snug opacity-85">A agenda e as listas de vocês dois, sempre iguais nos dois celulares.</p>
      </div>

      <div className="pb-8">
        {etapa === 'email' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void pedirCodigo()
            }}
            className="flex flex-col gap-3"
          >
            {google && (
              <>
                <button type="button" onClick={() => void entrarComGoogle()} disabled={ocupado} className={`${botao} flex items-center justify-center gap-3`}>
                  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.1 38 46.5 31.8 46.5 24.5z" />
                    <path fill="#FBBC05" d="M10.6 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6z" />
                    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
                  </svg>
                  Entrar com Google
                </button>
                <div className="flex items-center gap-3 py-1 text-[14px] opacity-75" aria-hidden="true">
                  <span className="h-px flex-1 bg-garrafa-tinta/40" /> ou pelo e-mail <span className="h-px flex-1 bg-garrafa-tinta/40" />
                </div>
              </>
            )}
            <label htmlFor="email" className="text-[15px] font-semibold">
              Seu e-mail
            </label>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              className={campo}
              aria-describedby={erro ? 'erro-entrar' : 'dica-entrar'}
            />
            <p id="dica-entrar" className="text-[14px] opacity-75">
              Enviamos um e-mail para você entrar. Sem senha.
            </p>
            {erro && (
              <p id="erro-entrar" role="alert" className="text-[15px] font-semibold text-erro-casca">
                {erro}
              </p>
            )}
            <button type="submit" disabled={ocupado || !email.includes('@')} className={botao}>
              {ocupado ? 'Enviando…' : 'Receber e-mail de entrada'}
            </button>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void confirmar()
            }}
            className="flex flex-col gap-3"
          >
            <button
              type="button"
              onClick={() => {
                setEtapa('email')
                setErro('')
                setCodigo('')
              }}
              className="-ml-2 flex h-11 items-center gap-1 self-start rounded-full px-2 text-[15px] font-semibold opacity-85"
            >
              <ArrowLeft size={18} aria-hidden="true" /> Trocar e-mail
            </button>
            <p className="text-[17px] leading-snug font-semibold">
              Abra o e-mail enviado para {email.trim()} e toque no link para entrar.
            </p>
            <label htmlFor="codigo" className="mt-2 text-[15px] opacity-85">
              Se o e-mail trouxer um código de 6 números, digite aqui
            </label>
            <input
              id="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={6}
              value={codigo}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(0, 6)
                setCodigo(v)
                if (v.length === 6) void confirmar(v)
              }}
              placeholder="000000"
              className={`${campo} condensado text-center text-[32px] font-bold tracking-[0.4em]`}
              aria-describedby={erro ? 'erro-codigo' : undefined}
            />
            {erro && (
              <p id="erro-codigo" role="alert" className="text-[15px] font-semibold text-erro-casca">
                {erro}
              </p>
            )}
            <button type="submit" disabled={ocupado || codigo.length < 6} className={botao}>
              {ocupado ? 'Conferindo…' : 'Entrar'}
            </button>
            <button type="button" onClick={() => void pedirCodigo()} disabled={ocupado} className="h-11 text-[15px] font-semibold opacity-85">
              Não chegou? Enviar de novo (veja também o spam)
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
