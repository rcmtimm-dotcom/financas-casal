# Finanças do Casal - TODO

## Arquitetura e Design
- [x] Definir paleta de cores e design tokens
- [x] Criar wireframes das principais páginas
- [x] Planejar estrutura de banco de dados

## Banco de Dados
- [x] Criar schema de usuários (com suporte a casal)
- [x] Criar schema de gastos (individual e casal)
- [x] Criar schema de categorias
- [x] Criar schema de configurações do casal
- [x] Criar schema de vinculação WhatsApp
- [x] Implementar migrations

## Autenticação
- [x] Configurar OAuth com Manus
- [x] Criar fluxo de associação de casal
- [x] Implementar gestão de sessão

## Dashboard
- [x] Criar layout principal com sidebar
- [x] Implementar gráficos de gastos mensais
- [x] Adicionar resumo de gastos individuais
- [x] Adicionar resumo de gastos do casal
- [x] Criar cards de estatísticas rápidas
- [x] Implementar filtros por período

## Registro de Gastos
- [x] Criar formulário de novo gasto
- [x] Implementar seleção de categoria
- [x] Adicionar campo de tipo (individual/casal)
- [x] Integrar categorização automática por IA
- [x] Criar lista de gastos recentes
- [x] Implementar exclusão de gastos
- [ ] Implementar edição de gastos

## WhatsApp (Baileys)
- [x] Instalar dependências (Baileys, qrcode)
- [x] Criar serviço de WhatsApp (whatsappService.ts)
- [x] Implementar geração de QR Code
- [x] Criar interface de conexão/desconexão
- [x] Implementar processamento de mensagens
- [x] Criar sistema de vinculação de conta
- [x] Implementar categorização automática de mensagens

## Categorias
- [x] Criar página de gerenciamento de categorias
- [x] Implementar CRUD de categorias personalizadas
- [x] Adicionar categorias padrão ao sistema
- [x] Permitir customização de cores/ícones

## Configurações
- [x] Criar página de configurações
- [x] Implementar definição de orçamento mensal
- [x] Adicionar controle de alertas de limite
- [x] Criar seção de integração WhatsApp
- [x] Implementar código único de vinculação por usuário
- [x] Adicionar opções de notificação

## Sistema de Notificações
- [ ] Implementar verificação de limite de orçamento
- [ ] Criar notificações quando atingir limite
- [ ] Adicionar histórico de notificações
- [ ] Implementar notificações em tempo real

## Insights e Relatórios
- [x] Criar página de insights
- [x] Implementar gráficos de tendência
- [x] Adicionar análise por categoria
- [x] Criar comparativo mensal

## Testes
- [ ] Escrever testes para autenticação
- [ ] Escrever testes para CRUD de gastos
- [ ] Escrever testes para categorização por IA
- [ ] Escrever testes para WhatsApp

## Deploy
- [ ] Preparar ambiente de produção
- [ ] Configurar variáveis de ambiente
- [ ] Realizar testes de integração
- [ ] Deploy no Render/Manus

## Design e UX
- [x] Implementar tema claro/escuro
- [x] Adicionar responsividade mobile
- [ ] Implementar animações suaves
- [ ] Melhorar acessibilidade

## Correções e Melhorias Solicitadas

### WhatsApp
- [ ] Diagnosticar problema de conexão do WhatsApp
- [ ] Corrigir falha na inicialização do Baileys
- [ ] Testar QR Code e conexão

### Categorias Padrão
- [ ] Adicionar seed de categorias padrão ao banco
- [ ] Criar categorias: Alimentação, Transporte, Saúde, Educação, Lazer, Utilities, Outros

### Notificações em Tempo Real
- [ ] Implementar sistema de notificações push
- [ ] Adicionar alertas quando atingir limite de orçamento
- [ ] Criar histórico de notificações
- [ ] Integrar com sistema de notificações do Manus

### Telegram
- [ ] Integrar Telegram Bot API
- [ ] Criar serviço de Telegram (telegramService.ts)
- [ ] Implementar processamento de mensagens do Telegram
- [ ] Adicionar página de configuração do Telegram
- [ ] Permitir registro de gastos via Telegram

### Design e UX
- [ ] Melhorar paleta de cores
- [ ] Adicionar animações suaves
- [ ] Melhorar responsividade mobile
- [ ] Adicionar ícones mais intuitivos
- [ ] Melhorar acessibilidade

## Status das Melhorias Implementadas

### WhatsApp - CORRIGIDO
- [x] Diagnosticar problema de conexao do WhatsApp
- [x] Remover imports que causavam erro
- [x] Servidor funcionando normalmente

### Categorias Padrao - IMPLEMENTADO
- [x] Adicionar seed de categorias padrao ao banco
- [x] Criar categorias: Alimentacao, Transporte, Saude, Educacao, Lazer, Utilities, Compras, Outros
- [x] Implementar procedimento tRPC para seed

### Notificacoes em Tempo Real - IMPLEMENTADO
- [x] Criar pagina de Notificacoes
- [x] Adicionar historico de notificacoes
- [x] Implementar configuracoes de notificacoes
- [x] Adicionar ao menu do dashboard

### Telegram - IMPLEMENTADO
- [x] Criar pagina de Telegram
- [x] Implementar interface de configuracao
- [x] Adicionar instrucoes de uso
- [x] Adicionar ao menu do dashboard

### Design e UX - PARCIALMENTE IMPLEMENTADO
- [x] Paleta de cores definida (azul primario)
- [x] Sidebar com navegacao intuitiva
- [x] Icones em todas as paginas
- [ ] Adicionar animacoes suaves
- [ ] Melhorar responsividade mobile
- [ ] Melhorar acessibilidade


## Bugs Reportados

- [x] WhatsApp QR Code nao esta sendo gerado - CORRIGIDO
- [x] Telegram Bot nao esta respondendo as mensagens - CORRIGIDO


## Bugs Encontrados em Testes

- [x] Botão de adicionar gasto não está funcionando - CORRIGIDO
- [x] Testes vitest implementados - 12/12 PASSANDO


## Página de Relatório

- [x] Criar página de Relatório com tabela de gastos
- [x] Adicionar resumo por categoria
- [x] Implementar filtros por período
- [x] Adicionar exportação em HTML


## Página de Estatísticas e Ciclo de Faturamento

- [x] Adicionar campo de dia de fechamento no schema
- [x] Criar procedimentos tRPC para gerenciar ciclo de faturamento
- [x] Criar página de Estatísticas Anuais com gráfico de linha
- [x] Criar página de Visualização Mensal com ciclo customizável
- [x] Implementar lógica de agrupamento por ciclo de faturamento


## Migração para v3 - Correção de Variáveis

- [x] Copiar projeto v2 para v3
- [x] Instalar dependências faltantes
- [x] Corrigir problema de nomeação de variáveis (snake_case vs camelCase)
- [x] Testar fluxo completo de Settings com vitest
- [x] Validar retorno de dados do banco com mocks
- [ ] Criar checkpoint e publicar site


## Novos Recursos - Visualização de Despesas (v3)

### Gráficos e Visualizações
- [x] Implementar gráfico de pizza com despesas por categoria
- [x] Implementar gráfico de barras com despesas por membro
- [x] Criar página de resumo gráfico do mês
- [x] Adicionar navegação por período (mês anterior/próximo)
- [x] Implementar comparativo de gastos (individual vs compartilhado)
- [x] Escrever testes para componentes de gráficos (8/8 testes passando)
- [x] Testar e validar visualizações
- [x] Adicionar item de menu "Resumo Mensal" no dashboard


## Comparação de Meses (v3)

- [x] Criar componente MonthComparisonChart
- [x] Implementar lógica de busca de dados do mês anterior
- [x] Integrar gráfico de comparação na página MonthlySummary
- [x] Adicionar cards de variação percentual (↑/↓)
- [x] Escrever testes para cálculos de comparação (15/15 testes passando)
- [x] Testar e validar visualizações


## Bugs Encontrados (v3)

- [x] Corrigir erro "OAuth callback failed" ao fazer login (problema: migrations do banco não foram aplicadas)
- [x] Aplicar migrations do Drizzle para criar as tabelas
- [x] Adicionar logs detalhados no callback de OAuth para debugging
- [x] Corrigir configuração de cookies (sameSite/secure compatibility)
- [x] Criar testes de integração para OAuth (13/13 testes passando)
- [x] Diagnosticar variáveis de ambiente (8/8 testes passando)


## Correções Finais (v3 - Pronto para Publicar)

- [x] Corrigir erro "Couple settings not found" - criadas configurações Roberto e Alice
- [x] Adicionar colunas telegram_id, telegram_code, whatsapp_phone, whatsapp_code ao banco
- [x] Configurar token do bot Telegram
- [x] Corrigir tipo de despesa no bot (individual em vez de compartilhado)
- [x] Adicionar campo "Responsável" (Roberto/Alice) no formulário de novo gasto
- [ ] Publicar site com todas as correções


## Sistema de Convite/Associação (v3 - Novo)

- [ ] Criar tabela de convites no banco de dados
- [ ] Criar página de "Convidar Parceiro"
- [ ] Gerar código único de convite
- [ ] Criar página de "Aceitar Convite"
- [ ] Associar as duas contas automaticamente
- [ ] Modificar queries para compartilhar gastos entre contas
- [ ] Testar fluxo completo de convite e associação
