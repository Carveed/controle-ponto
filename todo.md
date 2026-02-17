# TODO - Controle de Ponto

## Configuração Inicial
- [x] Gerar logo personalizado do aplicativo
- [x] Atualizar app.config.ts com nome e logo

## Tela Home (Marcação de Ponto)
- [x] Implementar relógio em tempo real
- [x] Criar botão principal "Marcar Ponto"
- [x] Implementar lógica de marcação de ponto com timestamp
- [x] Exibir últimas marcações do dia
- [x] Mostrar resumo de horas trabalhadas hoje
- [x] Adicionar feedback haptic ao marcar ponto

## Tela Histórico
- [x] Implementar calendário mensal com indicadores visuais
- [x] Criar lista de marcações por dia selecionado
- [x] Implementar edição de marcação existente
- [x] Adicionar funcionalidade de marcar dia não trabalhado
- [x] Adicionar funcionalidade de marcar folga
- [x] Adicionar funcionalidade de marcar saída antecipada
- [x] Implementar exclusão de marcação

## Tela Relatórios
- [x] Criar card de Banco de Horas com saldo total
- [x] Criar card de Horas Extras do mês
- [x] Criar card de Débito de Horas
- [x] Implementar gráfico de horas trabalhadas por semana
- [x] Adicionar filtro por período (semana/mês/ano)

## Tela Configurações
- [x] Implementar input de horas semanais configuráveis
- [x] Criar seletor de dias de trabalho
- [x] Adicionar toggle de modo escuro/claro
- [x] Implementar exportação de dados
- [x] Adicionar opção de limpar histórico com confirmação

## Lógica de Cálculos
- [x] Implementar cálculo de horas trabalhadas por dia
- [x] Implementar cálculo de banco de horas acumulado
- [x] Implementar cálculo de horas extras
- [x] Implementar cálculo de débito de horas
- [x] Recalcular automaticamente ao alterar configurações

## Armazenamento de Dados
- [x] Configurar AsyncStorage para persistência local
- [x] Criar tipos TypeScript para TimeEntry, DayRecord e Settings
- [x] Implementar funções de salvar/carregar marcações
- [x] Implementar funções de salvar/carregar configurações

## Navegação
- [x] Configurar Tab Bar com 4 abas (Home, Histórico, Relatórios, Configurações)
- [x] Adicionar ícones apropriados para cada aba

## Testes e Validação
- [x] Testar marcação de ponto
- [x] Testar edição de marcações
- [x] Testar cálculos de horas
- [x] Testar persistência de dados
- [x] Validar em modo claro e escuro

## Build e Entrega
- [x] Criar checkpoint final
- [ ] Gerar APK para Android
- [x] Criar página web interativa para visualização de dados


## Novas Funcionalidades Solicitadas

### Botões de Marcação Específica
- [x] Criar botões para Entrada, Pausa 1, Pausa 2 e Saída
- [x] Implementar validação de intervalo de 1h entre pausas
- [x] Exibir status visual de cada marcação

### Notificações Push
- [x] Configurar permissões de notificação no app
- [x] Implementar notificações para lembrete de marcação
- [x] Criar sistema de agendamento de notificações

### Dashboard Melhorado
- [x] Exibir entrada com horário
- [x] Exibir pausa 1 com horário
- [x] Exibir pausa 2 com horário
- [x] Exibir saída com horário
- [x] Mostrar duração de cada período trabalhado
