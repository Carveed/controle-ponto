# Design do Aplicativo de Controle de Ponto

## Visão Geral
Aplicativo mobile para controle de ponto com design moderno, simples e prático, seguindo Apple Human Interface Guidelines para uma experiência nativa iOS/Android.

## Paleta de Cores
- **Primary (Azul)**: #0a7ea4 - Botões principais, marcação de ponto
- **Success (Verde)**: #22C55E (light) / #4ADE80 (dark) - Banco de horas positivo
- **Warning (Amarelo)**: #F59E0B (light) / #FBBF24 (dark) - Alertas
- **Error (Vermelho)**: #EF4444 (light) / #F87171 (dark) - Débito de horas, horas extras
- **Background**: #ffffff (light) / #151718 (dark)
- **Surface**: #f5f5f5 (light) / #1e2022 (dark) - Cards

## Estrutura de Telas

### 1. Home (Marcação de Ponto)
**Conteúdo Principal:**
- Card grande com data atual e hora em tempo real
- Botão principal "Marcar Ponto" (grande, destaque visual)
- Lista das últimas 3 marcações do dia (entrada, saída, etc.)
- Resumo rápido do dia: horas trabalhadas hoje

**Funcionalidade:**
- Tap no botão registra ponto com timestamp
- Exibe feedback visual/haptic ao marcar
- Mostra status: "Trabalhando" ou "Fora do expediente"

### 2. Histórico
**Conteúdo Principal:**
- Calendário mensal compacto com indicadores visuais:
  - Dias trabalhados (ponto azul)
  - Folgas/não trabalhados (cinza)
  - Saídas antecipadas (laranja)
- Lista de marcações por dia selecionado
- Botão "Editar" em cada marcação

**Funcionalidade:**
- Tap no dia abre detalhes
- Swipe para editar/deletar marcação
- Adicionar marcação manual

### 3. Relatórios
**Conteúdo Principal:**
- Cards com métricas principais:
  - Banco de Horas (saldo total)
  - Horas Extras (mês atual)
  - Débito de Horas (se houver)
- Gráfico de barras: horas trabalhadas por semana
- Filtro por período (semana/mês/ano)

**Funcionalidade:**
- Tap em card expande detalhes
- Exportar relatório (futuro)

### 4. Configurações
**Conteúdo Principal:**
- Seção "Jornada de Trabalho":
  - Input: Horas semanais (ex: 40h)
  - Seletor: Dias de trabalho (seg-sex padrão)
- Seção "Aparência":
  - Toggle: Modo escuro/claro
- Seção "Dados":
  - Botão: Exportar dados
  - Botão: Limpar histórico (com confirmação)

**Funcionalidade:**
- Alterações salvam automaticamente
- Validação de inputs

## Fluxos Principais

### Fluxo 1: Marcar Ponto
1. Usuário abre app (Home)
2. Tap em "Marcar Ponto"
3. Feedback haptic + animação
4. Marcação aparece na lista
5. Resumo do dia atualiza

### Fluxo 2: Editar Marcação
1. Usuário vai para Histórico
2. Seleciona dia no calendário
3. Tap em marcação específica
4. Modal com horário editável
5. Confirma → salva alteração

### Fluxo 3: Marcar Folga/Saída Antecipada
1. Usuário vai para Histórico
2. Tap longo no dia ou botão "+"
3. Sheet com opções:
   - Dia não trabalhado
   - Folga
   - Saída antecipada (input de horário)
4. Confirma → marca no calendário

### Fluxo 4: Configurar Jornada
1. Usuário vai para Configurações
2. Altera "Horas semanais" (ex: 40 → 44)
3. Seleciona dias de trabalho
4. Sistema recalcula banco de horas automaticamente

## Componentes UI Chave

### Botão de Marcação de Ponto
- Grande (altura ~80px)
- Cor primária com gradiente sutil
- Ícone de relógio + texto "Marcar Ponto"
- Animação de escala ao pressionar (0.97)
- Haptic feedback (medium)

### Card de Métrica
- Fundo surface
- Título (ex: "Banco de Horas")
- Valor grande (ex: "+8h 30min")
- Cor do valor muda conforme saldo (verde/vermelho)
- Borda arredondada (12px)

### Item de Marcação
- Layout horizontal: Ícone | Tipo | Horário
- Swipe para revelar ações (editar/deletar)
- Separador sutil entre itens

## Considerações de Design

### Orientação
- **Portrait apenas** (9:16)
- Otimizado para uso com uma mão
- Botões principais na parte inferior (zona de alcance do polegar)

### Tipografia
- Títulos: Bold, 24-32px
- Corpo: Regular, 16px
- Métricas: Bold, 28-36px
- Line-height: 1.4-1.5x

### Espaçamento
- Padding de tela: 16-24px
- Gap entre cards: 12-16px
- Elementos internos: 8-12px

### Feedback
- Todos os botões: opacity 0.7 ao pressionar
- Ações principais: scale 0.97 + haptic light
- Confirmações: haptic success/error

## Dados e Lógica

### Armazenamento Local (AsyncStorage)
```typescript
interface TimeEntry {
  id: string;
  timestamp: Date;
  type: 'in' | 'out' | 'break_start' | 'break_end';
}

interface DayRecord {
  date: string; // YYYY-MM-DD
  entries: TimeEntry[];
  type: 'normal' | 'off' | 'early_leave';
  earlyLeaveTime?: Date;
}

interface Settings {
  weeklyHours: number; // ex: 40
  workDays: number[]; // ex: [1,2,3,4,5] (seg-sex)
}
```

### Cálculos
- **Horas trabalhadas no dia**: soma de (saída - entrada) - pausas
- **Banco de horas**: acumulado de (horas trabalhadas - jornada esperada)
- **Horas extras**: horas acima da jornada diária configurada
- **Débito**: banco de horas negativo

## Acessibilidade
- Labels descritivos em todos os botões
- Contraste mínimo WCAG AA
- Tamanho de toque mínimo: 44x44px
- Suporte a modo escuro
