# Guia de Implantação Permanente - Finanças do Casal

Este guia explica como colocar seu site no ar de forma permanente e gratuita.

## 1. Banco de Dados (Opções 100% Gratuitas)
Como o projeto usa MySQL, você precisa de um banco de dados online. Aqui estão as melhores opções gratuitas em 2026:

### Opção A: TiDB Cloud (Recomendada)
1. Crie uma conta no [TiDB Cloud](https://pingcap.com/tidb-cloud/).
2. Crie um cluster do tipo **"Serverless"** (é o plano gratuito).
3. Clique em "Connect" e copie a **Connection String**. Ela será sua `DATABASE_URL`.

### Opção B: Aiven
1. Crie uma conta no [Aiven.io](https://aiven.io/).
2. Crie um novo serviço **MySQL** e selecione o plano **"Free"**.
3. Copie a "Service URI" para usar como sua `DATABASE_URL`.

## 2. Hospedagem do Site (Recomendado: Vercel)
1. Crie uma conta na [Vercel](https://vercel.com/).
2. Instale a Vercel CLI ou conecte seu repositório do GitHub.
3. No painel da Vercel, adicione as seguintes **Environment Variables**:
   - `DATABASE_URL`: A URL que você copiou do Railway.
   - `JWT_SECRET`: Uma senha aleatória para segurança.
   - `VITE_APP_ID`: Seu ID de aplicativo (se houver).
   - `OAUTH_SERVER_URL`: URL do servidor de autenticação.

## 3. Comandos Úteis
Para rodar localmente ou preparar o banco:
```bash
pnpm install
npx drizzle-kit push # Sincroniza o banco de dados
pnpm build           # Gera a versão de produção
pnpm start           # Inicia o servidor
```

## 4. Estrutura de Pastas
- `/client`: Frontend (React + Vite)
- `/server`: Backend (Node.js + Express + tRPC)
- `/drizzle`: Esquema do banco de dados e migrações
