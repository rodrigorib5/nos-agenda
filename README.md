# Nós

Agenda e listas compartilhadas de um casal. É um PWA (instala na tela inicial do celular, funciona sem internet), publicado no GitHub Pages, com backend no Supabase.

- **Agenda**: hoje primeiro; cada evento é de uma pessoa ou dos dois. Os dias aparecem como ladrilhos hidráulicos: cantos azuis = pessoa 1, cantos terracota = pessoa 2, losango ocre = os dois.
- **Recorrência**: todo dia, semana, mês ou ano, com data final e "apagar só este dia".
- **Lembretes**: notificação push (Android; no iPhone só com o app instalado na tela de início, iOS 16.4+).
- **Novidades**: o que a outra pessoa criou ou mudou fica destacado até você ver.
- **Listas**: Compras e Casa, com marcar/desmarcar e "limpar comprados".
- **Offline**: tudo é salvo no aparelho primeiro e enviado quando a internet volta; sincronização em tempo real.
- **Google Agenda** (por link iCal, sem configurar Google Cloud):
  - *Nós → Google*: aba Nós → copie o link → no computador, em calendar.google.com, "Outras agendas" → **+** → **Do URL**. O Google atualiza esse tipo de agenda a cada algumas horas.
  - *Google → Nós*: Google Agenda → Configurações → sua agenda → **Integrar agenda** → copie o **Endereço secreto no formato iCal** e cole na aba Nós. Atualiza a cada 15 minutos; só leitura. Dá para mostrar só "Ocupado" no lugar dos títulos.

## Publicar (uma vez)

Precisa: `supabase login`, `gh auth login`, Node 22.

```bash
supabase orgs list                          # pegue o id da organização
scripts/publicar-supabase.sh <org-id>       # ou: scripts/publicar-supabase.sh --ref <ref-de-um-projeto-existente>
```

O script cria o projeto em São Paulo, aplica o banco (`supabase/migrations`), envia a configuração de login, publica as funções, grava os segredos e configura as variáveis do GitHub para o deploy. As chaves de produção ficam em `supabase/functions/.env.producao`, fora do git.

### E-mail de login (importante)

O servidor de e-mail padrão do Supabase só envia para membros da organização e poucas mensagens por hora. Por isso o jeito padrão de entrar é **e-mail e senha** (não precisa de e-mail nenhum chegar). Quem entrou antes por link define a senha em Nós › Senha. No plano grátis o e-mail também manda só um link, que no iPhone abre no Safari e não no app instalado. Ligue o envio pelo Gmail (grátis) com `scripts/ligar-email-gmail.sh`: crie antes uma senha de app em https://myaccount.google.com/apppasswords. O script pede a senha sem mostrá-la e volta o código de 6 números.

## Desenvolvimento local

```bash
npm install
supabase start                      # Postgres, Auth, Realtime e e-mails de teste (Mailpit em http://127.0.0.1:54324)
supabase functions serve            # funções em outra aba
npm run dev                         # http://localhost:5180/nos-agenda/
```

`.env.local` (fora do git) precisa de `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` (mostrados pelo `supabase start`) e `VITE_VAPID_PUBLIC_KEY`.

Teste de ponta a ponta (duas pessoas em dois "celulares", offline, Google): `node scripts/teste-local.mjs /tmp/capturas`. Use `APP=http://localhost:5181/nos-agenda/` com `npx vite preview --port 5181` para testar o build de produção.

## Estrutura

- `src/telas`: Agenda, Mês, Listas, Nós, Entrar, Boas-vindas
- `src/lib/sincronia.ts`: fila offline (IndexedDB/Dexie), envio, busca incremental e tempo real
- `supabase/functions/_shared/tempo.ts`: datas e recorrência no horário de Brasília, usado no app e nas funções
- `supabase/functions/send-reminders`: lembretes push (pg_cron a cada minuto)
- `supabase/functions/agenda-ics`: link iCal para o Google Agenda
- `supabase/functions/importar-google`: importa a agenda Google por iCal (pg_cron a cada 15 min)
