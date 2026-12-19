import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { supabase } from '../lib/supabase'

/** Define ou troca a senha, para entrar no app instalado sem depender de e-mail. */
export function SecaoSenha() {
  const [senha, setSenha] = useState('')
  const [estado, setEstado] = useState<'parado' | 'salvando' | 'salvo' | 'erro'>('parado')

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setEstado('salvando')
    const { error } = await supabase.auth.updateUser({ password: senha })
    setEstado(error ? 'erro' : 'salvo')
    if (!error) setSenha('')
  }

  return (
    <form onSubmit={(e) => void salvar(e)} className="rounded-[10px] border border-rejunte bg-placa p-4">
      <div className="flex gap-3">
        <KeyRound size={22} className="shrink-0 text-ativo" aria-hidden="true" />
        <p className="text-[15px]">Com uma senha você entra em qualquer aparelho, inclusive no app instalado no iPhone, sem esperar e-mail.</p>
      </div>
      <label htmlFor="nova-senha" className="mt-4 block text-[13px] font-bold text-tinta-2">
        Nova senha
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id="nova-senha"
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
          value={senha}
          onChange={(e) => {
            setSenha(e.target.value)
            setEstado('parado')
          }}
          className="h-12 min-w-0 flex-1 rounded-[10px] border border-rejunte bg-chao px-3 text-[16px] focus:border-ativo focus:outline-none"
        />
        <button type="submit" disabled={senha.length < 6 || estado === 'salvando'} className="h-12 shrink-0 rounded-[10px] bg-acao px-4 text-[15px] font-bold text-garrafa-tinta disabled:opacity-50">
          {estado === 'salvando' ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
      <p role="status" className="mt-2 text-[14px] font-semibold">
        {estado === 'salvo' && <span className="text-ativo">Senha salva. No app, entre com seu e-mail e essa senha.</span>}
        {estado === 'erro' && <span className="text-erro">Não deu para salvar. Confira a internet e use pelo menos 6 caracteres.</span>}
        {estado === 'parado' && senha.length > 0 && senha.length < 6 && <span className="text-tinta-2">Pelo menos 6 caracteres.</span>}
      </p>
    </form>
  )
}
