#!/usr/bin/env bash
# Cria o backend do Nós no Supabase (nuvem) e liga ao site no GitHub Pages.
# Uso: scripts/publicar-supabase.sh <org-id>        (veja os ids com: supabase orgs list)
#      scripts/publicar-supabase.sh --ref <ref>     (usar um projeto que já existe)
# Precisa: supabase login, gh auth login, node.
set -euo pipefail
cd "$(dirname "$0")/.."

json() { node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{$1})"; }

if [[ "${1:-}" == "--ref" ]]; then
  REF="${2:?informe o ref do projeto}"
else
  ORG="${1:?uso: scripts/publicar-supabase.sh <org-id>  (supabase orgs list)}"
  echo "» Criando projeto 'nos-agenda' em São Paulo (sa-east-1)…"
  SENHA="$(node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))")"
  SAIDA="$(supabase projects create nos-agenda --org-id "$ORG" --region sa-east-1 --db-password "$SENHA" -o json --yes)"
  REF="$(printf '%s' "$SAIDA" | json "const m=s.match(/\"(?:ref|id)\"\s*:\s*\"([a-z]{20})\"/);console.log(m?m[1]:'')")"
  [[ -n "$REF" ]] || { echo "Não consegui ler o ref do projeto:"; echo "$SAIDA"; exit 1; }
  echo "  ref: $REF (senha do banco não é necessária no dia a dia; se precisar, redefina no painel)"
  echo -n "» Esperando o projeto ficar pronto"
  for _ in $(seq 1 90); do
    if supabase projects list -o json | json "const p=JSON.parse(s).projects||JSON.parse(s);const x=(Array.isArray(p)?p:[]).find(p=>p.ref==='$REF');process.exit(x&&x.status==='ACTIVE_HEALTHY'?0:1)"; then break; fi
    echo -n "."; sleep 10
  done
  echo
fi

URL="https://$REF.supabase.co"

echo "» Ligando a pasta ao projeto…"
supabase link --project-ref "$REF" --yes

echo "» Enviando configuração de login (código por e-mail, URLs do site)…"
if ! supabase config push --yes >/dev/null 2>&1; then
  # Plano grátis sem SMTP próprio não aceita modelo de e-mail: envia o resto.
  echo "  (modelo de e-mail fica para quando houver SMTP próprio)"
  TMPW="$(mktemp -d)"; mkdir -p "$TMPW/supabase"; cp -r supabase/.temp "$TMPW/supabase/"
  node -e "const fs=require('fs');const s=fs.readFileSync('supabase/config.jsonc','utf8');const a=s.indexOf('      \"template\": {');const b=s.indexOf('      // Uncomment to customize notification email template');fs.writeFileSync('$TMPW/supabase/config.jsonc',a>0&&b>a?s.slice(0,a)+s.slice(b):s)"
  supabase config push --workdir "$TMPW" --yes >/dev/null
  rm -rf "$TMPW"
fi

echo "» Criando tabelas, regras de acesso e agendamentos…"
supabase db push --remote --yes

echo "» Gerando segredos de produção (notificações e agendamento)…"
SEG="supabase/functions/.env.producao"
if [[ ! -f "$SEG" ]]; then
  node -e "
    (async()=>{
      const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
      const pub=await crypto.subtle.exportKey('jwk',k.publicKey), priv=await crypto.subtle.exportKey('jwk',k.privateKey);
      const raw=Buffer.from(await crypto.subtle.exportKey('raw',k.publicKey)).toString('base64url');
      const cron=require('crypto').randomBytes(24).toString('hex');
      require('fs').writeFileSync('$SEG',
        'CRON_SECRET='+cron+'\nVAPID_KEYS_JSON='+JSON.stringify({publicKey:pub,privateKey:priv})+'\nVAPID_PUBLIC_KEY='+raw+'\nVAPID_CONTACT=mailto:nos-agenda@example.com\n',{mode:0o600});
    })()"
fi
supabase secrets set --env-file "$SEG" --yes

echo "» Publicando as funções (lembretes, link iCal, importar Google)…"
supabase functions deploy --yes

echo "» Guardando URL e segredo do agendador no Vault…"
SQL="$(mktemp)"
trap 'rm -f "$SQL"' EXIT
CRON="$(grep '^CRON_SECRET=' "$SEG" | cut -d= -f2-)"
cat > "$SQL" <<SQL
delete from vault.secrets where name in ('project_url', 'cron_secret');
select vault.create_secret('$URL', 'project_url');
select vault.create_secret('$CRON', 'cron_secret');
SQL
supabase db query --remote -f "$SQL" --yes >/dev/null

echo "» Lendo a chave pública do projeto…"
CHAVE="$(supabase projects api-keys --remote="$REF" -o json | json "const m=s.match(/sb_publishable_[A-Za-z0-9_-]+/);if(m)console.log(m[0]);else{const j=JSON.parse(s);const a=(Array.isArray(j)?j:j.keys||j.api_keys||[]).find(k=>k.name==='anon');console.log(a?a.api_key:'')}")"
[[ -n "$CHAVE" ]] || { echo "Não achei a chave pública (publishable/anon)."; exit 1; }
VAPID_PUB="$(grep '^VAPID_PUBLIC_KEY=' "$SEG" | cut -d= -f2-)"

echo "» Configurando o GitHub (variáveis públicas do site) e publicando…"
gh variable set VITE_SUPABASE_URL --body "$URL"
gh variable set VITE_SUPABASE_KEY --body "$CHAVE"
gh variable set VITE_VAPID_PUBLIC_KEY --body "$VAPID_PUB"
gh workflow run deploy.yml
echo
echo "Pronto. Em ~2 minutos o app estará em: https://$(gh api user -q .login).github.io/nos-agenda/"
echo "Guarde $SEG fora do git (já está no .gitignore). Ele tem as chaves das notificações."
