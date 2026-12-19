// Teste de ponta a ponta contra o Supabase local (supabase start) e o Vite (npm run dev).
// Simula duas pessoas em dois celulares. Uso: node scripts/teste-local.mjs <pasta-das-capturas>
import { chromium, devices } from 'playwright'

const APP = process.env.APP ?? 'http://localhost:5180/nos-agenda/'
const MAILPIT = 'http://127.0.0.1:54324/api/v1'
const out = process.argv[2] ?? '.'
const erros = []
const sufixo = Date.now().toString(36)

async function codigoPara(email) {
  for (let i = 0; i < 30; i++) {
    const r = await (await fetch(`${MAILPIT}/search?query=to:${encodeURIComponent(email)}`)).json()
    if (r.messages?.length) {
      const m = await (await fetch(`${MAILPIT}/message/${r.messages[0].ID}`)).json()
      const c = (m.Subject + ' ' + m.Text).match(/\b\d{6}\b/)
      if (c) return c[0]
    }
    await new Promise((s) => setTimeout(s, 500))
  }
  throw new Error('código não chegou para ' + email)
}

async function pessoa(browser, email, esquema = 'light', comSenha = false) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], colorScheme: esquema, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => erros.push(`${email} pageerror: ${e.message}`))
  p.on('console', (m) => m.type() === 'error' && erros.push(`${email} console: ${m.text()}`))
  await p.goto(APP)
  if (comSenha) {
    await p.getByRole('button', { name: 'Primeira vez aqui? Criar conta' }).click()
    await p.getByLabel('Seu e-mail').fill(email)
    await p.getByLabel('Escolha uma senha').fill('senha-teste-123')
    await p.getByRole('button', { name: 'Criar conta', exact: true }).click()
  } else {
    await p.getByRole('button', { name: 'Prefiro receber um código por e-mail' }).click()
    await p.getByLabel('Seu e-mail').fill(email)
    await p.getByRole('button', { name: 'Receber código' }).click()
    const c = await codigoPara(email)
    await p.getByLabel(/Código de 6 números/).fill(c)
  }
  await p.getByPlaceholder('Seu nome ou apelido').waitFor()
  return { ctx, p }
}

const b = await chromium.launch()
const shot = (p, nome) => p.screenshot({ path: `${out}/${nome}.png` })

// Tela de entrar (e-mail e código)
{
  const ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'pt-BR' })
  const p = await ctx.newPage()
  await p.goto(APP)
  await p.getByLabel('Senha', { exact: true }).waitFor()
  await shot(p, '00-entrar-senha')
  await p.getByRole('button', { name: 'Prefiro receber um código por e-mail' }).click()
  await shot(p, '00-entrar-email')
  await p.getByLabel('Seu e-mail').fill(`visita-${sufixo}@teste.local`)
  await p.getByRole('button', { name: 'Receber código' }).click()
  await p.getByLabel(/Código de 6 números/).waitFor()
  await shot(p, '00-entrar-codigo')
  await ctx.close()
}

// Pessoa 1 cria a agenda
const A = await pessoa(b, `rodrigo-${sufixo}@teste.local`)
await shot(A.p, '01-boas-vindas')
await A.p.getByPlaceholder('Seu nome ou apelido').fill('Rodrigo')
await A.p.getByRole('button', { name: 'Começar nossa agenda' }).click()
await A.p.getByRole('navigation', { name: 'Principal' }).waitFor()
await shot(A.p, '02-agenda-vazia')
await A.p.getByRole('button', { name: 'Nós', exact: true }).click()
await A.p.getByLabel(/^Código [A-Z0-9] /).waitFor()
const convite = (await A.p.getByLabel(/^Código [A-Z0-9] /).getAttribute('aria-label')).replace(/Código |\s/g, '')
await shot(A.p, '03-nos-convite')
console.log('convite', convite)

// Pessoa 2 entra com o código
const B = await pessoa(b, `ana-${sufixo}@teste.local`, 'dark', true)
await B.p.getByPlaceholder('Seu nome ou apelido').fill('Ana')
await B.p.getByRole('button', { name: 'Tenho um código de convite' }).click()
await B.p.getByLabel('Código de convite').fill(convite)
await B.p.getByRole('button', { name: 'Entrar na agenda' }).click()
await B.p.getByRole('navigation', { name: 'Principal' }).waitFor()

// Pessoa 1 cria eventos
async function novoEvento(p, { titulo, dono, hora, repete, local, diaTodo }) {
  await p.getByRole('button', { name: 'Novo evento' }).click()
  await p.getByPlaceholder('O que vai acontecer?').fill(titulo)
  if (dono) await p.locator('label', { hasText: dono }).click()
  if (diaTodo) await p.getByRole('switch', { name: 'Dia todo' }).click()
  if (hora) await p.locator('input[type=time]').first().fill(hora)
  if (repete) await p.getByLabel('Repetir', { exact: true }).selectOption({ label: repete })
  if (local) await p.getByLabel('Local').fill(local)
  await p.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await p.waitForTimeout(400)
}
await A.p.getByRole('button', { name: 'Agenda' }).click()
await novoEvento(A.p, { titulo: 'Academia', hora: '18:00', repete: 'Toda semana', local: 'Smart Fit' })
await novoEvento(A.p, { titulo: 'Jantar e cinema', dono: 'Nós dois', hora: '20:30', local: 'Shopping' })
await A.p.getByRole('button', { name: 'Novo evento' }).click()
await A.p.getByPlaceholder('O que vai acontecer?').fill('Mercado do mês')
await A.p.locator('label', { hasText: 'Nós dois' }).click()
await A.p.getByLabel('Repetir', { exact: true }).selectOption({ label: 'Todo mês' })
await A.p.waitForTimeout(700) // fim da animação da folha
await A.p.evaluate(() => document.querySelector('dialog .overflow-y-auto')?.scrollTo({ top: 0 }))
await shot(A.p, '04-editor')
await A.p.evaluate(() => {
  const d = document.querySelector('dialog .overflow-y-auto')
  d?.scrollTo({ top: d.scrollHeight })
})
await A.p.waitForTimeout(200)
await shot(A.p, '04b-editor-rolado')
await A.p.getByRole('button', { name: 'Fechar' }).click()

// Pessoa 2 cria um evento dela; pessoa 1 deve ver aceso
await novoEvento(B.p, { titulo: 'Aniversário da Lu', diaTodo: true, repete: 'Todo ano' })
await A.p.locator('text=Ana adicionou').first().waitFor({ timeout: 8000 }).catch(() => erros.push('Pessoa 1 não viu a novidade da Ana em tempo real'))
await shot(A.p, '05-agenda-com-novidade')
await A.p.waitForTimeout(4000)
if (await A.p.locator('text=Ana adicionou').count()) erros.push('Novidade não apagou depois de vista')
await shot(B.p, '06-agenda-escuro')

// Mês
await A.p.getByRole('button', { name: 'Mês' }).click()
await shot(A.p, '07-mes')

// Listas + offline
await A.p.getByRole('button', { name: 'Listas' }).click()
for (const x of ['Leite', 'Pão de forma', 'Café', 'Detergente']) {
  await A.p.getByLabel('Adicionar às compras').fill(x)
  await A.p.keyboard.press('Enter')
}
await A.p.getByRole('checkbox', { name: 'Café' }).click()
await B.ctx.setOffline(true)
await B.p.getByRole('button', { name: 'Listas' }).click()
await B.p.waitForTimeout(500)
await B.p.getByLabel('Adicionar às compras').fill('Banana')
await B.p.keyboard.press('Enter')
await shot(B.p, '08-listas-offline')
await B.ctx.setOffline(false)
await B.p.evaluate(() => window.dispatchEvent(new Event('online')))
await A.p.getByRole('checkbox', { name: 'Banana' }).waitFor({ timeout: 10000 }).catch(() => erros.push('Item criado offline não chegou'))
await A.p.getByRole('button', { name: /No carrinho/ }).click()
await shot(A.p, '09-listas')

// Google Agenda: link de saída + importar a agenda pública de feriados como exemplo
await A.p.getByRole('button', { name: 'Nós', exact: true }).click()
const link = await A.p.getByLabel('Link da agenda Nós').inputValue()
const ics = await (await fetch(link)).text()
if (!ics.includes('SUMMARY:Jantar e cinema')) erros.push('Link iCal sem os eventos')
await A.p.getByText('Trazer minha agenda Google para o Nós').scrollIntoViewIfNeeded()
await A.p.evaluate(() => window.scrollBy(0, 120))
await shot(A.p, '11b-google-importar')
await A.p.getByLabel('Endereço secreto no formato iCal').fill('https://calendar.google.com/calendar/ical/pt-br.brazilian%23holiday%40group.v.calendar.google.com/public/basic.ics')
await A.p.getByRole('button', { name: 'Conectar' }).click()
await A.p.getByText(/Conectada\. \d+ eventos/).waitFor({ timeout: 30000 }).catch(() => erros.push('Importação do Google não concluiu'))
await A.p.getByText('Google Agenda', { exact: true }).scrollIntoViewIfNeeded()
await shot(A.p, '11-google')
await A.p.getByRole('button', { name: 'Mês' }).click()
await A.p.getByRole('button', { name: 'Próximo mês' }).click()
await A.p.getByRole('button', { name: /^1 de janeiro/ }).click()
await shot(A.p, '12-mes-com-google')
await B.p.reload()
await B.p.getByRole('button', { name: 'Mês' }).click()
await B.p.getByRole('button', { name: 'Próximo mês' }).click()
await B.p.getByRole('button', { name: /^1 de janeiro/ }).click()
if (!(await B.p.getByText('Google', { exact: true }).count())) erros.push('Ana não vê os eventos do Google do Rodrigo')

// Computador (1440x900): mesma sessão da pessoa 1
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', storageState: await A.ctx.storageState() })
  const p = await ctx.newPage()
  await p.goto(APP)
  await p.getByRole('navigation', { name: 'Principal' }).waitFor()
  await p.getByText('Jantar e cinema').first().waitFor()
  await p.waitForTimeout(600)
  await shot(p, 'desktop')
  await p.getByRole('button', { name: 'Nós', exact: true }).click()
  await p.getByText('Ver o Nós dentro do Google Agenda').scrollIntoViewIfNeeded()
  await p.waitForTimeout(400)
  await shot(p, 'desktop-nos')
  await ctx.close()
}

// Senha: pessoa 1 (que entrou por código) define senha e entra num aparelho novo com ela
{
  await A.p.getByRole('button', { name: 'Nós', exact: true }).click()
  await A.p.getByLabel('Nova senha').fill('outra-senha-456')
  await A.p.getByRole('button', { name: 'Salvar' }).click()
  await A.p.getByText('Senha salva.').waitFor()
  await shot(A.p, '17-senha-salva')
  const ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'pt-BR' })
  const p = await ctx.newPage()
  await p.goto(APP)
  await p.getByLabel('Seu e-mail').fill(`rodrigo-${sufixo}@teste.local`)
  await p.getByLabel('Senha', { exact: true }).fill('senha-errada')
  await p.getByRole('button', { name: 'Entrar', exact: true }).click()
  await p.getByRole('alert').waitFor()
  await shot(p, '18-senha-errada')
  await p.getByLabel('Senha', { exact: true }).fill('outra-senha-456')
  await p.getByRole('button', { name: 'Entrar', exact: true }).click()
  await p.getByRole('navigation', { name: 'Principal' }).waitFor()
  await ctx.close()
  await A.p.getByRole('button', { name: 'Agenda', exact: true }).click()
}

// Recarregar offline: app abre do cache com dados locais
await A.ctx.setOffline(true)
await A.p.reload().catch(() => {})
await A.p.waitForTimeout(1500)
await A.p.getByRole('button', { name: 'Agenda' }).click().catch(() => erros.push('App não abriu offline'))
await shot(A.p, '10-offline-recarregado')

console.log(erros.length ? 'PROBLEMAS:\n' + erros.join('\n') : 'tudo certo')
await b.close()
