import React, { useEffect, useState } from 'react';
import { CustomLandingPageConfig, LandingPropKind } from '../types';
import {
  BuiltInLandingTemplateId,
  LANDING_PROPS_BY_TEMPLATE,
  SOFIA_LANDING_TEMPLATES,
} from './SofiaLandingShowcase';
import {
  ALL_LANDING_PROP_OPTIONS,
  CUSTOM_LANDING_THEMES,
  QUICK_BUILDER_PRESETS,
  loadSavedCustomLandingPages,
} from './LandingPageBuilder';

export interface QuickLaunchBuiltInArgs {
  templateId: BuiltInLandingTemplateId;
  prop?: LandingPropKind;
}

export interface QuickLaunchCustomArgs {
  config: CustomLandingPageConfig;
  prop?: LandingPropKind;
  productIdx?: number;
}

interface QuickAccessLandingStripProps {
  onLaunchBuiltIn: (args: QuickLaunchBuiltInArgs) => void;
  onLaunchCustom: (args: QuickLaunchCustomArgs) => void;
}

export const QuickAccessLandingStrip: React.FC<QuickAccessLandingStripProps> = ({
  onLaunchBuiltIn,
  onLaunchCustom,
}) => {
  return (
    <div className="bg-gray-950/90 border border-gray-800 rounded-lg p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
          Acesso Rápido · Landing Pages Pré-Configuradas com Produtos
        </span>
        <span className="text-[11px] text-gray-400">
          Clique na página ou direto em um produto para a Sofia demonstrar na mão
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
        {SOFIA_LANDING_TEMPLATES.map((tpl) => {
          const props = (LANDING_PROPS_BY_TEMPLATE[tpl.id] ?? []).filter((p) => p.id !== 'none');
          return (
            <div
              key={tpl.id}
              className="bg-gray-900/80 border border-gray-800 hover:border-gray-600 rounded-md p-2.5 flex flex-col justify-between gap-2 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onLaunchBuiltIn({ templateId: tpl.id })}
                  className="text-left min-w-0 cursor-pointer group"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-sm shrink-0"
                      style={{ backgroundColor: tpl.accentHex }}
                    />
                    <span className="text-xs font-semibold text-white group-hover:text-cyan-300 truncate transition-colors">
                      {tpl.brand}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 truncate mt-0.5">{tpl.segment}</div>
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchBuiltIn({ templateId: tpl.id })}
                  className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-[10px] font-semibold text-gray-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  Abrir →
                </button>
              </div>

              <div className="flex flex-wrap gap-1 pt-1.5 border-t border-gray-800/80">
                {props.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onLaunchBuiltIn({ templateId: tpl.id, prop: item.id })}
                    className="px-2 py-0.5 rounded bg-gray-950 hover:bg-amber-400/20 border border-gray-800 hover:border-amber-400/60 text-[10px] font-medium text-gray-300 hover:text-amber-200 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    {item.id === 'diamond-ring-hand' ? 'Anel + Zoom' : item.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          );
        })}

        {/* Quick 1-click launch for ready custom product store presets */}
        <div className="bg-gray-900/80 border border-gray-800 hover:border-cyan-500/50 rounded-md p-2.5 flex flex-col justify-between gap-2 transition-colors">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-cyan-400 shrink-0" />
              <span className="text-xs font-semibold text-white truncate">
                Lojas Prontas com 3 Produtos
              </span>
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              Catálogo editável com preço e demonstração ao vivo
            </div>
          </div>
          <div className="flex flex-wrap gap-1 pt-1.5 border-t border-gray-800/80">
            {QUICK_BUILDER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onLaunchCustom({
                    config: {
                      ...preset.config,
                      id: preset.id,
                      updatedAt: Date.now(),
                    },
                    prop: preset.config.defaultProp,
                    productIdx: 0,
                  })
                }
                className="px-2 py-0.5 rounded bg-gray-950 hover:bg-cyan-500/20 border border-gray-800 hover:border-cyan-400/60 text-[10px] font-medium text-cyan-200 whitespace-nowrap cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

interface QuickAccessLandingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchBuiltIn: (args: QuickLaunchBuiltInArgs) => void;
  onLaunchCustom: (args: QuickLaunchCustomArgs) => void;
  onOpenCreatorInSettings: (tab?: 'builder' | 'applications') => void;
}

export const QuickAccessLandingModal: React.FC<QuickAccessLandingModalProps> = ({
  isOpen,
  onClose,
  onLaunchBuiltIn,
  onLaunchCustom,
  onOpenCreatorInSettings,
}) => {
  const [savedPages, setSavedPages] = useState<CustomLandingPageConfig[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSavedPages(loadSavedCustomLandingPages());
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Acesso rápido às Landing Pages com produtos"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#0C0D11] border border-zinc-800 rounded-xl shadow-2xl flex flex-col overflow-hidden text-zinc-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-base sm:text-lg font-clean-sans font-semibold text-white">
              Landing Pages Pré-Configuradas com Produtos
            </h2>
            <p className="text-xs text-zinc-400">
              Acesso rápido em 1 clique — escolha uma página ou clique direto no produto para a Sofia demonstrar ao vivo na mão.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCreatorInSettings('builder');
              }}
              className="px-3.5 py-2 rounded-md bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
            >
              Criar Nova Landing Page
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar acesso rápido"
              className="px-3 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 whitespace-nowrap cursor-pointer transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* 1. Five Curated Full-Screen Editorial Showcase LPs */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
                5 Landing Pages Editoriais com Manipulação de Produtos
              </h3>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCreatorInSettings('applications');
                }}
                className="text-xs font-medium text-amber-300 hover:text-amber-200 whitespace-nowrap cursor-pointer"
              >
                Ver Sofia & Aplicações →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {SOFIA_LANDING_TEMPLATES.map((tpl, idx) => {
                const props = (LANDING_PROPS_BY_TEMPLATE[tpl.id] ?? []).filter(
                  (p) => p.id !== 'none'
                );
                return (
                  <div
                    key={tpl.id}
                    className="bg-zinc-950 border border-zinc-800 hover:border-zinc-600 rounded-lg overflow-hidden flex flex-col justify-between transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLaunchBuiltIn({ templateId: tpl.id });
                      }}
                      className="text-left block w-full cursor-pointer group"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-900">
                        <img
                          src={tpl.imageUrl}
                          alt={tpl.imageAlt}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                        <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] text-zinc-300 truncate">
                              0{idx + 1}. {tpl.segment}
                            </div>
                            <div className="text-sm font-semibold text-white truncate">
                              {tpl.brand}
                            </div>
                          </div>
                          <span
                            className="w-3 h-3 rounded-sm shrink-0 border border-white/30"
                            style={{ backgroundColor: tpl.accentHex }}
                          />
                        </div>
                      </div>
                    </button>

                    <div className="p-3 space-y-2.5">
                      <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                        {tpl.headline}
                      </p>

                      {/* Direct 1-click product buttons */}
                      <div className="space-y-1.5 pt-2 border-t border-zinc-800/80">
                        <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 block">
                          Produtos na mão da Sofia
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {props.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                onClose();
                                onLaunchBuiltIn({ templateId: tpl.id, prop: item.id });
                              }}
                              className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-amber-400 hover:text-zinc-950 border border-zinc-700 hover:border-amber-300 text-[11px] font-medium text-zinc-200 whitespace-nowrap cursor-pointer transition-colors"
                            >
                              {item.id === 'diamond-ring-hand'
                                ? 'Anel no Dedo + Zoom'
                                : item.shortLabel}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Four Pre-Configured Product Catalog Landing Pages (Ready to preview & edit) */}
          <div className="space-y-3 pt-2 border-t border-zinc-800">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
              4 Lojas Pré-Configuradas com Vitrine de 3 Produtos e Preços
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {QUICK_BUILDER_PRESETS.map((preset) => {
                const theme =
                  CUSTOM_LANDING_THEMES[preset.config.themeId] ??
                  CUSTOM_LANDING_THEMES['luxury-dark'];
                const fullConfig: CustomLandingPageConfig = {
                  ...preset.config,
                  id: preset.id,
                  updatedAt: Date.now(),
                };
                return (
                  <div
                    key={preset.id}
                    className="bg-zinc-950 border border-zinc-800 hover:border-zinc-600 rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: theme.accentHex }}
                          />
                          <h4 className="text-sm font-semibold text-white truncate">
                            {preset.config.brand}
                          </h4>
                          <span className="text-[11px] text-zinc-400 truncate">
                            · {preset.config.segment}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                          {preset.config.headline}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchCustom({
                            config: fullConfig,
                            prop: preset.config.defaultProp,
                            productIdx: 0,
                          });
                        }}
                        className="px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                        style={{ backgroundColor: theme.accentHex, color: theme.accentInkHex }}
                      >
                        Abrir LP →
                      </button>
                    </div>

                    {/* 3 Direct Clickable Product Rows */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2.5 border-t border-zinc-800/80">
                      {preset.config.products.map((prod, pIdx) => {
                        const propInfo = ALL_LANDING_PROP_OPTIONS.find((o) => o.id === prod.prop);
                        return (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => {
                              onClose();
                              onLaunchCustom({
                                config: fullConfig,
                                prop: prod.prop,
                                productIdx: pIdx,
                              });
                            }}
                            className="text-left p-2 rounded bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-500 transition-colors cursor-pointer"
                          >
                            <div className="text-[11px] font-semibold text-white truncate">
                              {prod.name}
                            </div>
                            <div
                              className="text-[10px] font-medium mt-0.5 truncate"
                              style={{ color: theme.accentHex }}
                            >
                              {prod.price} · {propInfo ? propInfo.shortLabel : 'Ao vivo'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. User's Saved Custom Landing Pages (if any) */}
          {savedPages.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-zinc-800">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-400">
                Meus Projetos Salvos ({savedPages.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedPages.map((item) => {
                  const theme =
                    CUSTOM_LANDING_THEMES[item.themeId] ?? CUSTOM_LANDING_THEMES['luxury-dark'];
                  return (
                    <div
                      key={item.id}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: theme.accentHex }}
                          />
                          <span className="text-sm font-semibold text-white truncate">
                            {item.brand}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {item.segment} · {item.products.length} produtos
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchCustom({
                            config: item,
                            prop: item.defaultProp,
                            productIdx: 0,
                          });
                        }}
                        className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        Abrir ao Vivo →
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
