'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Scissors,
  Clock,
  Calendar,
  Users,
  Palette,
  Sliders,
  ChevronRight,
} from 'lucide-react';

interface ColorToken {
  name: string;
  role: string;
  hex: string;
  usage: string;
  swatchClass: string;
}

const COLOR_TOKENS: ColorToken[] = [
  {
    name: 'Preto Obsidiana',
    role: '60% Fundo Dominante',
    hex: '#060708',
    usage: 'Canvas principal do app, reduz fadiga visual e economiza bateria OLED no Android.',
    swatchClass: 'bg-[#060708] border border-white/15',
  },
  {
    name: 'Carbono Profundo',
    role: '30% Superfície Nível 1',
    hex: '#101312',
    usage: 'Cartões de serviço, blocos de horário, seletores de dia e painéis administrativos.',
    swatchClass: 'bg-[#101312] border border-white/15',
  },
  {
    name: 'Grafite Slate',
    role: 'Superfície Nível 2',
    hex: '#161B18',
    usage: 'Estados de hover, inputs de formulário, campos de busca e painéis secundários.',
    swatchClass: 'bg-[#161B18] border border-white/15',
  },
  {
    name: 'Verde Menta Primário',
    role: '10% Ação Principal',
    hex: '#34D399',
    usage: 'CTAs primários, aba ativa, dia/horário selecionado e feedback de confirmação.',
    swatchClass: 'bg-[#34D399]',
  },
  {
    name: 'Verde Esmeralda Neon',
    role: 'Destaque de Realce',
    hex: '#22C55E',
    usage: 'Estados de foco, indicadores de fila aberta e bordas de seleção ativa.',
    swatchClass: 'bg-[#22C55E]',
  },
  {
    name: 'Texto em Menta Escuro',
    role: 'Contraste AA/AAA',
    hex: '#04140B',
    usage: 'Texto e ícones sobre botões verde menta/neon, garantindo contraste acima de 10:1.',
    swatchClass: 'bg-[#04140B] border border-emerald-400/40',
  },
];

export function StyleGuideView() {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [previewSelected, setPreviewSelected] = useState(true);
  const [previewNav, setPreviewNav] = useState<'agendar' | 'fila' | 'perfil'>('agendar');

  const handleCopy = (hex: string) => {
    navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1600);
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Header */}
      <section className="space-y-3 border-b border-white/8 pb-8">
        <p className="text-xs font-medium text-emerald-400">Sistema Visual &amp; Diretrizes Android</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-white tracking-tight text-balance">
          Guia de Estilo de UI — Tema Escuro &amp; Verde Menta
        </h1>
        <p className="text-zinc-400 text-sm md:text-base max-w-3xl leading-relaxed">
          Especificação visual projetada para legibilidade imediata em telas móveis Android e desktops,
          equilibrando 60% de preto obsidiana, 30% de cinzas carbono profundos e 10% de verde menta
          concentrado exclusivamente nos pontos de decisão do cliente.
        </p>
      </section>

      {/* 1. Paleta de Cores */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl md:text-2xl font-semibold text-white">
              01. Paleta de Cores (Regra 60-30-10)
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Clique em qualquer token para copiar o código hexadecimal.
            </p>
          </div>
          <span className="text-xs text-zinc-400 font-mono-tabular">WCAG AA/AAA Contrast</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {COLOR_TOKENS.map((token) => (
            <button
              key={token.hex}
              type="button"
              onClick={() => handleCopy(token.hex)}
              className="text-left bg-[#101312] border border-white/8 hover:border-emerald-400/40 rounded-2xl p-4 transition-colors flex flex-col gap-3 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3">
                <div className={`w-12 h-12 rounded-xl shrink-0 ${token.swatchClass}`} />
                <span className="font-mono-tabular text-xs text-zinc-300 flex items-center gap-1.5">
                  {copiedHex === token.hex ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-zinc-500" />
                      <span>{token.hex}</span>
                    </>
                  )}
                </span>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-emerald-400 font-medium">{token.role}</p>
                <h3 className="text-base font-semibold text-white">{token.name}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{token.usage}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 2. Tipografia */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-xl md:text-2xl font-semibold text-white">
            02. Tipografia e Números Tabulares
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Regra 2+1: Outfit para títulos marcantes, Plus Jakarta Sans para leitura rápida e JetBrains Mono
            para horários, preços e senhas da fila sem deslocamento lateral.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-2">
            <p className="text-xs text-emerald-400">Display · Outfit SemiBold/Bold</p>
            <p className="font-display text-2xl font-bold text-white">Proximo</p>
            <p className="text-xs text-zinc-400">
              Usada em cabeçalhos de tela, títulos de seções e chamadas principais com balanceamento de linha.
            </p>
          </div>
          <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-2">
            <p className="text-xs text-emerald-400">Corpo · Plus Jakarta Sans 400/600</p>
            <p className="text-base font-medium text-zinc-100">
              Agendamento rápido de terça a sábado com confirmação instantânea.
            </p>
            <p className="text-xs text-zinc-400">
              Leitura confortável em fundos escuros com espaçamento óptico leve e alto contraste.
            </p>
          </div>
          <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-2">
            <p className="text-xs text-emerald-400">Dados · JetBrains Mono Tabular</p>
            <p className="font-mono-tabular text-2xl font-semibold text-white">14:30 · R$ 75,00</p>
            <p className="text-xs text-zinc-400">
              Alinhamento vertical perfeito para grade de horários, durações e senhas (#F04).
            </p>
          </div>
        </div>
      </section>

      {/* 3. Botões e Zona do Polegar */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-xl md:text-2xl font-semibold text-white">
            03. Recomendações de Botões (Alvo Mínimo 44px)
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            No Android, todos os botões clicáveis possuem altura mínima de 44px a 48px e bordas de 12px
            (rounded-xl), priorizando o verde menta apenas na ação principal de cada tela.
          </p>
        </div>

        <div className="bg-[#101312] border border-white/8 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="space-y-2.5">
            <button
              type="button"
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 active:scale-[0.98] transition-all cursor-pointer"
            >
              Confirmar Agendamento
            </button>
            <p className="text-xs font-medium text-white">Primário (CTA Único)</p>
            <p className="text-xs text-zinc-400">
              Fundo #34D399 e texto #04140B. Máximo de 1 por bloco de tela para evitar indecisão.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#161B18] border border-emerald-400/40 text-emerald-300 font-medium text-sm hover:bg-emerald-400/10 active:scale-[0.98] transition-all cursor-pointer"
            >
              Entrar na Fila Online
            </button>
            <p className="text-xs font-medium text-white">Secundário Destaque</p>
            <p className="text-xs text-zinc-400">
              Superfície carbono com borda esmeralda translúcida para ações alternativas importantes.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#161B18] border border-white/10 text-zinc-200 font-medium text-sm hover:border-white/25 active:scale-[0.98] transition-all cursor-pointer"
            >
              Alterar Horário
            </button>
            <p className="text-xs font-medium text-white">Neutro Estrutural</p>
            <p className="text-xs text-zinc-400">
              Para filtros, navegação secundária e ações reversíveis sem competição visual.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0C0E0D] border border-white/5 text-zinc-600 font-medium text-sm cursor-not-allowed"
            >
              Domingo Fechado
            </button>
            <p className="text-xs font-medium text-white">Desabilitado / Bloqueado</p>
            <p className="text-xs text-zinc-400">
              Sempre acompanhado de rótulo explícito do motivo, nunca apenas pela cor.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Barras de Navegação */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-xl md:text-2xl font-semibold text-white">
            04. Barras de Navegação (Thumb-Zone Mobile &amp; Desktop)
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            No mobile Android, a barra superior tem apenas título e ação de conta (48px), enquanto os 4
            destinos principais ficam na barra inferior fixa (56px), respeitando o limite de 15% de área fixa.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Interactive Mobile Bottom Bar Specimen */}
          <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">Protótipo Barra Inferior Android</span>
              <span className="font-mono-tabular text-xs text-zinc-400">56px altura · 4 abas</span>
            </div>
            <div className="bg-[#060708] border border-white/10 rounded-2xl overflow-hidden">
              <div className="p-4 text-xs text-zinc-400 border-b border-white/5 flex items-center justify-between">
                <span className="font-display font-semibold text-white text-sm">Proximo</span>
                <span className="text-emerald-400 font-medium">Aba: {previewNav}</span>
              </div>
              <div className="h-14 bg-[#0A0C0B] grid grid-cols-3 border-t border-white/10">
                {[
                  { id: 'agendar' as const, label: 'Agendar', Icon: Calendar },
                  { id: 'fila' as const, label: 'Fila', Icon: Users },
                  { id: 'perfil' as const, label: 'Barbeiro', Icon: Sliders },
                ].map(({ id, label, Icon }) => {
                  const isActive = previewNav === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPreviewNav(id)}
                      className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                        isActive ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-[11px] font-medium">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Ícone de 20px acima de legenda curta (11px). Evite rótulos com mais de duas palavras ou
              cápsulas coloridas em torno dos ícones.
            </p>
          </div>

          {/* Service Card Anatomy Specimen */}
          <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">05. Anatomia do Cartão de Serviço</span>
              <span className="text-xs text-zinc-400">Clique para testar seleção</span>
            </div>

            <button
              type="button"
              onClick={() => setPreviewSelected((v) => !v)}
              className={`w-full text-left rounded-2xl p-5 border transition-colors cursor-pointer ${
                previewSelected
                  ? 'bg-[#121D17] border-emerald-400'
                  : 'bg-[#0C0F0E] border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span>Combo</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">60 min</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white">Corte e Barba</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    Degradê ou corte na tesoura com modelagem completa de barba na toalha quente.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#161B18] border border-white/10 flex items-center justify-center shrink-0">
                  <Scissors className="w-5 h-5 text-emerald-400" />
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/8 flex items-center justify-between">
                <span className="font-mono-tabular text-lg font-semibold text-white">R$ 75,00</span>
                <span
                  className={`text-xs font-semibold flex items-center gap-1 ${
                    previewSelected ? 'text-emerald-400' : 'text-zinc-400'
                  }`}
                >
                  {previewSelected ? (
                    <>
                      <Check className="w-4 h-4" />
                      Selecionado
                    </>
                  ) : (
                    <>
                      Selecionar
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </span>
              </div>
            </button>

            <ul className="text-xs text-zinc-400 space-y-1.5 list-disc pl-4">
              <li>Metadados limpos em texto plano separados por ponto central (&quot;Combo · 60 min&quot;).</li>
              <li>Elevação única sem cartões aninhados dentro de cartões ou barras laterais grossas.</li>
              <li>Preço tabular alinhado à esquerda e estado claro à direita.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Summary Rules */}
      <section className="bg-[#101312] border border-white/8 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
            <Clock className="w-4 h-4" />
            <span>Micro-interações &le; 200ms</span>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Transições suaves de cor e escala no toque sem atrasos bloqueantes para confirmar horários.
          </p>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
            <Palette className="w-4 h-4" />
            <span>Sem Ruído Decorativo</span>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Evita pílulas acumuladas, pontos piscando ou textos em caixa alta sem função prática.
          </p>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
            <Calendar className="w-4 h-4" />
            <span>Disponibilidade Clara</span>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Dias fechados (Dom/Seg padrão ou feriados) exibem o motivo textual direto ao cliente.
          </p>
        </div>
      </section>
    </div>
  );
}
