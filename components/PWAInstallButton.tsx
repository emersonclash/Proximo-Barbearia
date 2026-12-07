'use client';

import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isOnline, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {!isInstalled && (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[48px] px-5 py-3 rounded-xl bg-[#161B18] border border-emerald-400/40 text-emerald-300 font-medium text-sm hover:bg-emerald-400/10 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{isInstallable ? 'Instalar App Android' : 'Instalar no Android'}</span>
        </button>
      )}

      {!isOnline && (
        <div className="fixed bottom-16 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#161B18] border border-amber-400/40 px-3.5 py-2 text-xs font-medium text-amber-300">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Modo offline — exibindo dados em cache</span>
        </div>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="android-install-title"
        >
          <div className="w-full sm:max-w-lg bg-[#101312] border border-white/10 rounded-t-3xl sm:rounded-2xl p-6 space-y-5 max-h-[88vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#121D17] border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h2 id="android-install-title" className="font-display text-lg font-bold text-white">
                    Instalar Proximo no Android
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Funciona em tela cheia como aplicativo nativo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Fechar instruções"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="bg-[#161B18] border border-white/8 rounded-xl p-4 space-y-2 text-sm text-zinc-300">
                <p className="font-semibold text-white">No iPhone / iPad (Safari):</p>
                <ol className="list-decimal pl-5 space-y-1 text-xs text-zinc-300 leading-relaxed">
                  <li>Toque no ícone de <strong>Compartilhar</strong> na barra inferior do Safari.</li>
                  <li>Role e toque em <strong>Adicionar à Tela de Início</strong>.</li>
                  <li>Confirme tocando em <strong>Adicionar</strong>.</li>
                </ol>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-[#161B18] border border-white/8 rounded-xl p-4 space-y-2">
                  <p className="text-sm font-semibold text-emerald-400">
                    Método 1: Instalação Direta pelo Chrome (Recomendado)
                  </p>
                  <ol className="list-decimal pl-5 space-y-1.5 text-xs text-zinc-300 leading-relaxed">
                    <li>Abra o link publicado do app no <strong>Google Chrome</strong> do seu Android.</li>
                    <li>Toque no menu <strong>⋮</strong> (canto superior direito) e selecione <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
                    <li>Confirme em <strong>Instalar</strong>. O Android cria o WebAPK nativo com ícone do Proximo e abertura em tela cheia.</li>
                  </ol>
                </div>

                <div className="bg-[#161B18] border border-white/8 rounded-xl p-4 space-y-2">
                  <p className="text-sm font-semibold text-white">
                    Método 2: Gerar arquivo .APK / .AAB (Play Store)
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    No seu computador com Node.js e JDK/Android SDK, use o Bubblewrap apontando para o manifesto publicado:
                  </p>
                  <pre className="bg-[#060708] border border-white/10 rounded-lg p-3 text-[11px] font-mono-tabular text-emerald-300 overflow-x-auto">
{`npm i -g @bubblewrap/cli
bubblewrap init --manifest https://SEU-DOMINIO/manifest.webmanifest
bubblewrap build`}
                  </pre>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Esse processo gera os arquivos <span className="font-mono-tabular text-zinc-200">app-release-signed.apk</span> e <span className="font-mono-tabular text-zinc-200">app-release-bundle.aab</span> prontos para instalar ou publicar.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[46px] rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
