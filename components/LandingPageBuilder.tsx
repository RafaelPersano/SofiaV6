import React, { useMemo, useState } from 'react';
import {
  AvatarConfig,
  ClothingPattern,
  ClothingStyle,
  CustomLandingPageConfig,
  CustomLandingProductItem,
  CustomLandingThemeId,
  LandingPropKind,
} from '../types';

export interface LandingPropCatalogEntry {
  id: LandingPropKind;
  label: string;
  shortLabel: string;
  category: string;
}

export const ALL_LANDING_PROP_OPTIONS: LandingPropCatalogEntry[] = [
  { id: 'diamond-ring-hand', label: 'Anel de Diamante no Dedo', shortLabel: 'Anel no Dedo', category: 'Joalheria' },
  { id: 'jewelry-box', label: 'Caixa de Joia 18k', shortLabel: 'Caixa Joia', category: 'Joalheria' },
  { id: 'jewelry-necklace', label: 'Colar 18k', shortLabel: 'Colar 18k', category: 'Joalheria' },
  { id: 'arch-blueprint', label: 'Planta & Projeto', shortLabel: 'Planta', category: 'Arquitetura' },
  { id: 'house-key', label: 'Chave da Residência', shortLabel: 'Chave Casa', category: 'Imóveis' },
  { id: 'ev-keyfob', label: 'Chave Smart EV', shortLabel: 'Chave Smart', category: 'Automotivo' },
  { id: 'material-swatch', label: 'Amostras de Materiais', shortLabel: 'Amostras', category: 'Design' },
  { id: 'serum-dropper', label: 'Sérum Conta-Gotas', shortLabel: 'Sérum', category: 'Skincare' },
  { id: 'botanical-jar', label: 'Creme Barreira', shortLabel: 'Creme', category: 'Skincare' },
  { id: 'smartphone', label: 'Smartphone Ao Vivo', shortLabel: 'Smartphone', category: 'Tecnologia' },
];

export interface CustomLandingThemeSpec {
  id: CustomLandingThemeId;
  label: string;
  isDark: boolean;
  surfaceHex: string;
  cardBgHex: string;
  borderHex: string;
  inkHex: string;
  mutedHex: string;
  accentHex: string;
  accentInkHex: string;
}

export const CUSTOM_LANDING_THEMES: Record<CustomLandingThemeId, CustomLandingThemeSpec> = {
  'luxury-dark': {
    id: 'luxury-dark',
    label: 'Alta Joalheria Escuro',
    isDark: true,
    surfaceHex: '#0A0A0D',
    cardBgHex: '#131318',
    borderHex: '#27252E',
    inkHex: '#F7F3EA',
    mutedHex: '#B6ADA0',
    accentHex: '#D9B77A',
    accentInkHex: '#14110C',
  },
  'editorial-stone': {
    id: 'editorial-stone',
    label: 'Editorial Travertino',
    isDark: false,
    surfaceHex: '#F7F3EC',
    cardBgHex: '#FFFFFF',
    borderHex: '#E4DCCF',
    inkHex: '#1C1917',
    mutedHex: '#57534E',
    accentHex: '#8C6A43',
    accentInkHex: '#FFFFFF',
  },
  'studio-minimal': {
    id: 'studio-minimal',
    label: 'Estúdio Dark Minimal',
    isDark: true,
    surfaceHex: '#111113',
    cardBgHex: '#18181B',
    borderHex: '#2A2A30',
    inkHex: '#FAFAFA',
    mutedHex: '#A1A1AA',
    accentHex: '#E4E4E7',
    accentInkHex: '#09090B',
  },
  'botanical-light': {
    id: 'botanical-light',
    label: 'Botânica Claro',
    isDark: false,
    surfaceHex: '#F5F7F4',
    cardBgHex: '#FFFFFF',
    borderHex: '#DCE5DD',
    inkHex: '#18241E',
    mutedHex: '#4B5E53',
    accentHex: '#1F4E3D',
    accentInkHex: '#FFFFFF',
  },
  'kinetic-cobalt': {
    id: 'kinetic-cobalt',
    label: 'Cinético Escuro',
    isDark: true,
    surfaceHex: '#090D16',
    cardBgHex: '#111827',
    borderHex: '#1F2937',
    inkHex: '#F8FAFC',
    mutedHex: '#94A3B8',
    accentHex: '#38BDF8',
    accentInkHex: '#08121E',
  },
};

export const DEFAULT_CUSTOM_LANDING_CONFIG: CustomLandingPageConfig = {
  id: 'custom-default-1',
  brand: 'Atelier Aurelia',
  segment: 'Alta Joalheria & Sob Medida',
  headline: 'Joias autorais apresentadas ao vivo no detalhe da luz.',
  subheadline:
    'A Sofia conduz cada cliente pela coleção em tempo real, demonstra o anel solitário no dedo com zoom natural e agenda atendimento privativo.',
  primaryCtaLabel: 'Agendar Atendimento Privado',
  openingSpeech:
    'Bem-vindo ao Atelier Aurelia. Veja o caimento do nosso anel solitário 18k na mão e escolha qual peça deseja explorar agora.',
  themeId: 'luxury-dark',
  clothingStyle: 'off-shoulder',
  shirtColor: '#17151C',
  enabledProps: ['diamond-ring-hand', 'jewelry-box', 'jewelry-necklace'],
  defaultProp: 'diamond-ring-hand',
  autoRingZoom: true,
  products: [
    {
      id: 'prod-1',
      name: 'Solitário Éclat 2.4ct',
      price: 'R$ 48.900',
      description: 'Lapidação esmeralda em ouro champanhe 18k com garras artesanais.',
      prop: 'diamond-ring-hand',
      sofiaPitch:
        'Observe a lapidação esmeralda do Solitário Éclat 2.4ct no meu dedo anelar: as facetas em degrau devolvem um brilho limpo e arquitetônico.',
    },
    {
      id: 'prod-2',
      name: 'Cofre Edição Privada',
      price: 'R$ 64.000',
      description: 'Estojo em veludo sob encomenda com certificado GIA e gravação a mão.',
      prop: 'jewelry-box',
      sofiaPitch:
        'No Cofre Edição Privada, cada peça acompanha certificado GIA e personalização interna gravada no ateliê.',
    },
    {
      id: 'prod-3',
      name: 'Colar Ligne d’Or 18k',
      price: 'R$ 29.500',
      description: 'Corrente escultural articulada com acabamento acetinado em ouro 18k.',
      prop: 'jewelry-necklace',
      sofiaPitch:
        'O Colar Ligne d’Or acompanha a linha da clavícula com elos articulados que refletem a luz de forma sutil.',
    },
  ],
  updatedAt: Date.now(),
};

export const QUICK_BUILDER_PRESETS: Array<{
  id: string;
  label: string;
  niche: string;
  config: Omit<CustomLandingPageConfig, 'id' | 'updatedAt'>;
}> = [
  {
    id: 'preset-jewelry',
    label: 'Alta Joalheria',
    niche: 'Anel no dedo + zoom',
    config: {
      brand: 'Atelier Aurelia',
      segment: 'Alta Joalheria & Sob Medida',
      headline: 'Joias autorais apresentadas ao vivo no detalhe da luz.',
      subheadline:
        'A Sofia demonstra o anel solitário no dedo com zoom natural, apresenta o estojo 18k e agenda atendimento privativo.',
      primaryCtaLabel: 'Agendar Atendimento Privado',
      openingSpeech:
        'Bem-vindo ao Atelier Aurelia. Veja o brilho do nosso anel solitário no dedo e clique em qualquer peça para explorar os detalhes.',
      themeId: 'luxury-dark',
      clothingStyle: 'off-shoulder',
      shirtColor: '#17151C',
      enabledProps: ['diamond-ring-hand', 'jewelry-box', 'jewelry-necklace'],
      defaultProp: 'diamond-ring-hand',
      autoRingZoom: true,
      products: DEFAULT_CUSTOM_LANDING_CONFIG.products,
    },
  },
  {
    id: 'preset-real-estate',
    label: 'Imóveis & Arquitetura',
    niche: 'Planta, chave e travertino',
    config: {
      brand: 'Casa Monteverde',
      segment: 'Residências Autorais',
      headline: 'Arquitetura em pedra natural apresentada por quem conhece cada ambiente.',
      subheadline:
        'A Sofia mostra a planta baixa, amostras de acabamento e entrega das chaves em uma visita consultiva imediata.',
      primaryCtaLabel: 'Reservar Visita Privada',
      openingSpeech:
        'Olá, sou a Sofia na Casa Monteverde. Estou com a planta das residências de 420 m² em mãos — qual detalhe do projeto você quer ver primeiro?',
      themeId: 'editorial-stone',
      clothingStyle: 'blazer',
      shirtColor: '#EAE4D8',
      enabledProps: ['arch-blueprint', 'house-key', 'material-swatch'],
      defaultProp: 'arch-blueprint',
      autoRingZoom: false,
      products: [
        {
          id: 're-1',
          name: 'Residência Jardim 420 m²',
          price: 'R$ 6,8 milhões',
          description: 'Pé-direito duplo de 6m, jardim interno e fachada em travertino bruto.',
          prop: 'arch-blueprint',
          sofiaPitch:
            'Na planta da Residência Jardim, toda a área social se integra ao pátio central com iluminação zenital contínua.',
        },
        {
          id: 're-2',
          name: 'Entrega Turnkey Exclusiva',
          price: 'Pronta em 2026',
          description: 'Automação luminotécnica, marcenaria italiana e fechadura biométrica.',
          prop: 'house-key',
          sofiaPitch:
            'A entrega turnkey já inclui automação completa e marcenaria sob medida para receber suas chaves sem obra.',
        },
        {
          id: 're-3',
          name: 'Paleta Travertino & Carvalho',
          price: 'Personalizável',
          description: 'Pedra romana escovada combinada com carvalho europeu natural.',
          prop: 'material-swatch',
          sofiaPitch:
            'Veja a textura do travertino escovado ao lado do carvalho: materiais pensados para envelhecer com elegância.',
        },
      ],
    },
  },
  {
    id: 'preset-skincare',
    label: 'Skincare & Beleza',
    niche: 'Sérum e creme na mão',
    config: {
      brand: 'Botânica Lume',
      segment: 'Dermocosmética Limpa',
      headline: 'Rotina celular sob medida guiada por pele e luminosidade real.',
      subheadline:
        'A Sofia manipula o sérum e o creme barreira ao vivo, explica os ativos e recomenda o protocolo ideal para sua pele.',
      primaryCtaLabel: 'Montar Meu Protocolo',
      openingSpeech:
        'Bem-vinda à Botânica Lume. Estou com o nosso Sérum de Vitamina C Estabilizada aqui na mão — me diga seu tipo de pele para montarmos sua rotina.',
      themeId: 'botanical-light',
      clothingStyle: 'vneck',
      shirtColor: '#1F4E3D',
      enabledProps: ['serum-dropper', 'botanical-jar', 'smartphone'],
      defaultProp: 'serum-dropper',
      autoRingZoom: false,
      products: [
        {
          id: 'sk-1',
          name: 'Sérum Luminosidade 15%',
          price: 'R$ 289',
          description: 'Vitamina C pura com ácido ferúlico e esqualano vegetal.',
          prop: 'serum-dropper',
          sofiaPitch:
            'Apenas três gotas do Sérum Luminosidade pela manhã devolvem viço imediato sem pesar em peles mistas.',
        },
        {
          id: 'sk-2',
          name: 'Creme Barreira Ceramidas',
          price: 'R$ 249',
          description: 'Reparação noturna profunda com complexo triplo de ceramidas.',
          prop: 'botanical-jar',
          sofiaPitch:
            'O Creme Barreira sela a hidratação durante o sono e acalma a sensibilidade logo na primeira semana.',
        },
        {
          id: 'sk-3',
          name: 'Diagnóstico Facial Digital',
          price: 'Cortesia',
          description: 'Acompanhamento de evolução de textura e hidratação pelo celular.',
          prop: 'smartphone',
          sofiaPitch:
            'Pelo acompanhamento digital, ajustamos as concentrações da sua rotina a cada mudança de estação.',
        },
      ],
    },
  },
  {
    id: 'preset-auto',
    label: 'Automotivo & Tech',
    niche: 'Chave smart e app',
    config: {
      brand: 'Veloce GT-X',
      segment: 'Mobilidade Elétrica 800V',
      headline: 'Performance elétrica de 680 cv explicada no ritmo da sua rota.',
      subheadline:
        'A Sofia demonstra a chave smart e a telemetria embarcada, calcula autonomia real e agenda seu test-drive exclusivo.',
      primaryCtaLabel: 'Agendar Test-Drive',
      openingSpeech:
        'Olá, bem-vindo à Veloce GT-X. Com a chave smart em mãos, posso mostrar autonomia, recarga de 18 minutos e agenda de test-drive.',
      themeId: 'kinetic-cobalt',
      clothingStyle: 'turtleneck',
      shirtColor: '#253240',
      enabledProps: ['ev-keyfob', 'smartphone', 'material-swatch'],
      defaultProp: 'ev-keyfob',
      autoRingZoom: false,
      products: [
        {
          id: 'au-1',
          name: 'Chave Smart UWB',
          price: 'De série',
          description: 'Acesso por aproximação com memória de banco, suspensão e clima.',
          prop: 'ev-keyfob',
          sofiaPitch:
            'A Chave Smart reconhece seu perfil antes mesmo de abrir a porta e ajusta suspensão e climatização automaticamente.',
        },
        {
          id: 'au-2',
          name: 'App Telemetria 800V',
          price: 'Conectividade 5G',
          description: 'Planejamento de recarga ultra-rápida e monitoramento térmico em tempo real.',
          prop: 'smartphone',
          sofiaPitch:
            'No app de telemetria, você acompanha a recarga de 10% a 80% em apenas 18 minutos com rota inteligente.',
        },
        {
          id: 'au-3',
          name: 'Cabine Alcantara & Carbono',
          price: 'Pacote Track',
          description: 'Acabamento acústico em fibra forjada e revestimento esportivo sustentável.',
          prop: 'material-swatch',
          sofiaPitch:
            'O pacote de cabine combina fibra de carbono fosca com Alcantara respirável de alta durabilidade.',
        },
      ],
    },
  },
];

export interface SofiaApplicationItem {
  number: string;
  title: string;
  sector: string;
  description: string;
  actionLabel: string;
  targetTemplate?: 'lumiere' | 'verona' | 'kinetic' | 'monolith' | 'solare';
  presetId?: string;
}

export const SOFIA_APPLICATIONS_LIST: SofiaApplicationItem[] = [
  {
    number: '01',
    title: 'Alta Joalheria & Relojoaria',
    sector: 'Demonstração no dedo + zoom',
    description:
      'A Sofia veste anéis solitários, gira a mão na luz de estúdio com zoom óptico natural e conduz clientes para atendimento reservado.',
    actionLabel: 'Ver Maison Lumière',
    targetTemplate: 'lumiere',
    presetId: 'preset-jewelry',
  },
  {
    number: '02',
    title: 'Imóveis & Arquitetura',
    sector: 'Planta, chave e acabamentos',
    description:
      'Apresentação consultiva de lançamentos e casas autorais manipulando plantas, amostras de pedra e chaves em tempo real.',
    actionLabel: 'Ver Atelier Verona',
    targetTemplate: 'verona',
    presetId: 'preset-real-estate',
  },
  {
    number: '03',
    title: 'Automotivo & Mobilidade',
    sector: 'Chave smart e telemetria',
    description:
      'Explica autonomia, performance e pacotes de cabine por voz ao vivo, qualificando leads direto para test-drive.',
    actionLabel: 'Ver Kinetic GT-01',
    targetTemplate: 'kinetic',
    presetId: 'preset-auto',
  },
  {
    number: '04',
    title: 'Skincare, Moda & E-commerce',
    sector: 'Manipulação de frascos e kits',
    description:
      'Demonstra séruns, cremes e rotinas personalizadas respondendo dúvidas sobre textura, uso e ingredientes sem sair da página.',
    actionLabel: 'Ver Solaré Botânica',
    targetTemplate: 'solare',
    presetId: 'preset-skincare',
  },
  {
    number: '05',
    title: 'Design Industrial & B2B',
    sector: 'Amostras técnicas e portfólio',
    description:
      'Conduz compradores corporativos por materiais, especificações e diferenciais de engenharia com autoridade editorial.',
    actionLabel: 'Ver Monolith',
    targetTemplate: 'monolith',
  },
  {
    number: '06',
    title: 'Sua Landing Page Sob Medida',
    sector: 'Marca, oferta e produtos próprios',
    description:
      'Personalize título, identidade visual, figurino da Sofia e os produtos que ela manipula na mão em menos de dois minutos.',
    actionLabel: 'Configurar agora',
    presetId: 'preset-jewelry',
  },
];

const CUSTOM_LPS_STORAGE_KEY = 'sofia_custom_landing_pages_v1';

export function loadSavedCustomLandingPages(): CustomLandingPageConfig[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_LPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomLandingPageConfig =>
        item && typeof item.id === 'string' && typeof item.brand === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomLandingPagesList(items: CustomLandingPageConfig[]): void {
  try {
    window.localStorage.setItem(CUSTOM_LPS_STORAGE_KEY, JSON.stringify(items.slice(0, 12)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

interface SofiaApplicationsCtaProps {
  isDark?: boolean;
  accentHex?: string;
  accentInkHex?: string;
  compact?: boolean;
  onStartCreateLanding: (presetId?: string) => void;
  onOpenExampleTemplate: (templateId: 'lumiere' | 'verona' | 'kinetic' | 'monolith' | 'solare') => void;
  onTalkToSofia?: () => void;
}

export const SofiaApplicationsCtaSection: React.FC<SofiaApplicationsCtaProps> = ({
  isDark = true,
  accentHex = '#D9B77A',
  accentInkHex = '#12100C',
  compact = false,
  onStartCreateLanding,
  onOpenExampleTemplate,
  onTalkToSofia,
}) => {
  const surfaceClass = isDark
    ? 'bg-[#0C0C10] text-zinc-100 border-zinc-800'
    : 'bg-[#F8F5EF] text-stone-900 border-stone-200';
  const cardClass = isDark
    ? 'bg-zinc-950/90 border-zinc-800 hover:border-zinc-600'
    : 'bg-white border-stone-200 hover:border-stone-400';
  const mutedClass = isDark ? 'text-zinc-400' : 'text-stone-600';

  return (
    <section
      aria-label="Sofia e suas aplicações em landing pages"
      className={`border ${surfaceClass} ${compact ? 'rounded-xl p-4 sm:p-5' : 'border-x-0 py-16 sm:py-20 px-6 lg:px-12'}`}
    >
      <div className={compact ? 'space-y-5' : 'max-w-[1360px] mx-auto space-y-10'}>
        {/* Editorial CTA Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.18em]"
              style={{ color: accentHex }}
            >
              Sofia para Marcas & Conversão ao Vivo
            </p>
            <h2
              className={`font-luxury-serif font-medium tracking-tight leading-[1.1] ${
                compact ? 'text-xl sm:text-2xl' : 'text-3xl sm:text-4xl lg:text-5xl'
              }`}
            >
              Uma apresentadora viva que demonstra seus produtos e converte visitantes na hora.
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${mutedClass}`}>
              Voz consultiva em tempo real, manipulação física de produtos com zoom natural, cortes de câmera automáticos e captura qualificada de contatos — tudo integrado à identidade da sua página.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onStartCreateLanding()}
              className="px-5 py-3 text-xs sm:text-sm font-semibold rounded-md transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: accentHex, color: accentInkHex }}
            >
              Criar Minha Landing Page com a Sofia
            </button>
            {onTalkToSofia && (
              <button
                type="button"
                onClick={onTalkToSofia}
                className={`px-4 py-3 text-xs sm:text-sm font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark
                    ? 'border-zinc-700 text-zinc-100 hover:border-zinc-400'
                    : 'border-stone-300 text-stone-900 hover:border-stone-700'
                }`}
              >
                Falar com a Sofia ao vivo
              </button>
            )}
          </div>
        </div>

        {/* Applications Grid */}
        <div
          className={`grid gap-3 ${
            compact ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
          }`}
        >
          {SOFIA_APPLICATIONS_LIST.map((app) => (
            <div
              key={app.number}
              className={`border rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors ${cardClass}`}
            >
              <div className="space-y-1.5">
                <div className={`text-[11px] font-medium ${mutedClass}`}>
                  {app.number}. {app.sector}
                </div>
                <h3 className={`font-semibold ${compact ? 'text-sm' : 'text-base'}`}>
                  {app.title}
                </h3>
                <p className={`text-xs leading-relaxed ${mutedClass}`}>{app.description}</p>
              </div>
              <div className="pt-2 border-t border-current/10 flex items-center justify-between gap-2">
                {app.targetTemplate ? (
                  <button
                    type="button"
                    onClick={() => onOpenExampleTemplate(app.targetTemplate!)}
                    className="text-xs font-semibold hover:underline whitespace-nowrap cursor-pointer"
                    style={{ color: accentHex }}
                  >
                    {app.actionLabel} →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStartCreateLanding(app.presetId)}
                    className="text-xs font-semibold hover:underline whitespace-nowrap cursor-pointer"
                    style={{ color: accentHex }}
                  >
                    {app.actionLabel} →
                  </button>
                )}
                {app.presetId && app.targetTemplate && (
                  <button
                    type="button"
                    onClick={() => onStartCreateLanding(app.presetId)}
                    className={`text-[11px] font-medium hover:underline whitespace-nowrap cursor-pointer ${mutedClass}`}
                  >
                    Usar como base
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

interface LandingPageBuilderPanelProps {
  draft: CustomLandingPageConfig;
  savedPages: CustomLandingPageConfig[];
  onChangeDraft: (next: CustomLandingPageConfig) => void;
  onSaveDraft: (item: CustomLandingPageConfig) => void;
  onDeleteSaved: (id: string) => void;
  onLaunchLive: (config: CustomLandingPageConfig) => void;
  onApplyLookToSofia?: (patch: Partial<AvatarConfig>, label: string) => void;
}

const CLOTHING_CHOICES: Array<{ id: ClothingStyle; label: string }> = [
  { id: 'off-shoulder', label: 'Ombro a Ombro' },
  { id: 'blazer', label: 'Blazer Alfaiataria' },
  { id: 'turtleneck', label: 'Gola Alta' },
  { id: 'vneck', label: 'Decote V' },
  { id: 'dress-shirt', label: 'Camisa Social' },
  { id: 'floral-dress', label: 'Vestido Boutique' },
];

const FABRIC_SWATCHES = ['#17151C', '#EAE4D8', '#C8B49A', '#1F4E3D', '#253240', '#7A2E2E'];

export const LandingPageBuilderPanel: React.FC<LandingPageBuilderPanelProps> = ({
  draft,
  savedPages,
  onChangeDraft,
  onSaveDraft,
  onDeleteSaved,
  onLaunchLive,
  onApplyLookToSofia,
}) => {
  const [editingProductIdx, setEditingProductIdx] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');

  const activeProduct: CustomLandingProductItem | undefined = draft.products[editingProductIdx] ?? draft.products[0];
  const themeSpec = CUSTOM_LANDING_THEMES[draft.themeId] ?? CUSTOM_LANDING_THEMES['luxury-dark'];

  const togglePropEnabled = (propId: LandingPropKind) => {
    const exists = draft.enabledProps.includes(propId);
    let nextEnabled: LandingPropKind[];
    if (exists) {
      nextEnabled = draft.enabledProps.filter((p) => p !== propId);
    } else {
      nextEnabled = [...draft.enabledProps, propId];
    }
    const nextDefault =
      draft.defaultProp === propId && exists
        ? nextEnabled[0] ?? 'none'
        : !exists && draft.defaultProp === 'none'
          ? propId
          : draft.defaultProp;

    onChangeDraft({
      ...draft,
      enabledProps: nextEnabled,
      defaultProp: nextDefault,
      updatedAt: Date.now(),
    });
  };

  const updateProductField = (
    idx: number,
    patch: Partial<CustomLandingProductItem>
  ) => {
    const nextProducts = draft.products.map((prod, i) =>
      i === idx ? { ...prod, ...patch } : prod
    );
    let nextEnabled = draft.enabledProps;
    if (patch.prop && patch.prop !== 'none' && !nextEnabled.includes(patch.prop)) {
      nextEnabled = [...nextEnabled, patch.prop];
    }
    onChangeDraft({
      ...draft,
      enabledProps: nextEnabled,
      products: nextProducts,
      updatedAt: Date.now(),
    });
  };

  const applyPreset = (presetId: string) => {
    const preset = QUICK_BUILDER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChangeDraft({
      ...preset.config,
      id: `custom-${Date.now()}`,
      updatedAt: Date.now(),
    });
    setEditingProductIdx(0);
    setStatusMessage(`Modelo "${preset.label}" carregado no editor.`);
    window.setTimeout(() => setStatusMessage(''), 2600);
  };

  const handleSave = () => {
    const cleanBrand = draft.brand.trim() || 'Minha Marca';
    const nextItem: CustomLandingPageConfig = {
      ...draft,
      id: draft.id || `custom-${Date.now()}`,
      brand: cleanBrand,
      updatedAt: Date.now(),
    };
    onSaveDraft(nextItem);
    setStatusMessage(`Landing page "${cleanBrand}" salva nos seus projetos.`);
    window.setTimeout(() => setStatusMessage(''), 2800);
  };

  const selectableDefaultProps = useMemo(() => {
    const enabledSet = new Set(draft.enabledProps);
    return ALL_LANDING_PROP_OPTIONS.filter((opt) => enabledSet.has(opt.id));
  }, [draft.enabledProps]);

  return (
    <div className="space-y-4">
      {/* Top Action Bar & Niche Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-gray-800">
        <div className="space-y-0.5">
          <h4 className="text-sm font-semibold text-white">
            Criar Landing Page com Manipulação de Produtos
          </h4>
          <p className="text-[11px] text-gray-400">
            Configure marca, produtos na mão da Sofia, zoom do anel e lance sua página interativa ao vivo.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSave}
            className="px-3 py-1.5 rounded-md bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs font-medium text-gray-100 whitespace-nowrap cursor-pointer transition-colors"
          >
            Salvar Projeto
          </button>
          <button
            type="button"
            onClick={() => onLaunchLive(draft)}
            className="px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: themeSpec.accentHex, color: themeSpec.accentInkHex }}
          >
            Visualizar ao Vivo →
          </button>
        </div>
      </div>

      {statusMessage && (
        <p className="text-xs text-emerald-400 font-medium">{statusMessage}</p>
      )}

      {/* Quick Niche Presets */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block">
          Começar a partir de um segmento
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {QUICK_BUILDER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="px-2.5 py-2 rounded-lg bg-gray-950 hover:bg-gray-800/90 border border-gray-800 hover:border-gray-600 text-left transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-gray-100 truncate">{preset.label}</div>
              <div className="text-[10px] text-gray-400 truncate">{preset.niche}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Section 1: Identity, Copy & Visual Direction */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-950/75 border border-gray-800/90 rounded-lg p-3.5">
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-gray-300 block">Nome da Marca</label>
          <input
            type="text"
            value={draft.brand}
            onChange={(e) => onChangeDraft({ ...draft, brand: e.target.value })}
            placeholder="Ex.: Atelier Aurelia"
            className="w-full px-2.5 py-1.5 rounded-md bg-gray-900 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-gray-300 block">Segmento / Nicho</label>
          <input
            type="text"
            value={draft.segment}
            onChange={(e) => onChangeDraft({ ...draft, segment: e.target.value })}
            placeholder="Ex.: Alta Joalheria, Imóveis, Skincare"
            className="w-full px-2.5 py-1.5 rounded-md bg-gray-900 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <label className="text-[11px] font-medium text-gray-300 block">Título Principal (Headline)</label>
          <input
            type="text"
            value={draft.headline}
            onChange={(e) => onChangeDraft({ ...draft, headline: e.target.value })}
            placeholder="Promessa principal da sua landing page"
            className="w-full px-2.5 py-1.5 rounded-md bg-gray-900 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <label className="text-[11px] font-medium text-gray-300 block">Subtítulo / Proposta</label>
          <textarea
            rows={2}
            value={draft.subheadline}
            onChange={(e) => onChangeDraft({ ...draft, subheadline: e.target.value })}
            placeholder="Explique o diferencial e o papel da Sofia na apresentação"
            className="w-full px-2.5 py-1.5 rounded-md bg-gray-900 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400 resize-none"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-gray-300 block">Texto do Botão Principal (CTA)</label>
          <input
            type="text"
            value={draft.primaryCtaLabel}
            onChange={(e) => onChangeDraft({ ...draft, primaryCtaLabel: e.target.value })}
            placeholder="Ex.: Agendar Demonstração"
            className="w-full px-2.5 py-1.5 rounded-md bg-gray-900 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-gray-300 block">Paleta & Direção Visual</label>
          <div className="grid grid-cols-5 gap-1.5 pt-0.5">
            {(Object.values(CUSTOM_LANDING_THEMES) as CustomLandingThemeSpec[]).map((th) => (
              <button
                key={th.id}
                type="button"
                title={th.label}
                onClick={() => onChangeDraft({ ...draft, themeId: th.id })}
                className={`h-8 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                  draft.themeId === th.id
                    ? 'border-cyan-400 ring-1 ring-cyan-400 scale-[1.03]'
                    : 'border-gray-700 hover:border-gray-500'
                }`}
                style={{ backgroundColor: th.surfaceHex }}
              >
                <span
                  className="w-3.5 h-3.5 rounded-sm border border-white/25"
                  style={{ backgroundColor: th.accentHex }}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="sm:col-span-2 space-y-1">
          <label className="text-[11px] font-medium text-gray-300 block">
            Fala de Abertura da Sofia na Página
          </label>
          <input
            type="text"
            value={draft.openingSpeech}
            onChange={(e) => onChangeDraft({ ...draft, openingSpeech: e.target.value })}
            placeholder="O que a Sofia diz assim que o visitante abre a landing page"
            className="w-full px-2.5 py-1.5 rounded-md bg-gray-900 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
        </div>

        {/* Sofia Outfit for this LP */}
        <div className="sm:col-span-2 pt-2 border-t border-gray-800/80 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-gray-300">
              Figurino & Estampa da Sofia nesta Landing Page
            </span>
            {onApplyLookToSofia && (
              <button
                type="button"
                onClick={() =>
                  onApplyLookToSofia(
                    {
                      clothingStyle: draft.clothingStyle,
                      shirtColor: draft.shirtColor,
                      clothingPattern: draft.clothingPattern ?? 'solid',
                      shirtSecondaryColor: draft.shirtSecondaryColor ?? '#D9B77A',
                    },
                    draft.brand
                  )
                }
                className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Aplicar roupa no avatar principal
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {CLOTHING_CHOICES.map((cl) => (
                <button
                  key={cl.id}
                  type="button"
                  onClick={() => onChangeDraft({ ...draft, clothingStyle: cl.id })}
                  className={`px-2.5 py-1 rounded text-[11px] border cursor-pointer transition-colors ${
                    draft.clothingStyle === cl.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-semibold'
                      : 'bg-gray-900 border-gray-800 text-gray-300 hover:border-gray-600'
                  }`}
                >
                  {cl.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {FABRIC_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Cor do tecido ${hex}`}
                  onClick={() => onChangeDraft({ ...draft, shirtColor: hex })}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                    draft.shirtColor === hex ? 'border-cyan-400 scale-110' : 'border-gray-700'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {(
              [
                { id: 'solid', label: 'Liso' },
                { id: 'houndstooth', label: 'Pied-de-Poule' },
                { id: 'tweed', label: 'Tweed' },
                { id: 'herringbone', label: 'Espinha de Peixe' },
                { id: 'chevron', label: 'Chevron' },
                { id: 'art-deco', label: 'Art Déco' },
                { id: 'marble', label: 'Mármore' },
                { id: 'botanical-leaves', label: 'Folhagem' },
                { id: 'floral', label: 'Floral' },
                { id: 'leopard', label: 'Onça' },
                { id: 'zebra', label: 'Zebra' },
                { id: 'stars', label: 'Constelação' },
                { id: 'plaid', label: 'Xadrez' },
                { id: 'dots', label: 'Poá' },
              ] as Array<{ id: ClothingPattern; label: string }>
            ).map((pat) => (
              <button
                key={pat.id}
                type="button"
                onClick={() => onChangeDraft({ ...draft, clothingPattern: pat.id })}
                className={`px-2 py-0.5 rounded text-[10.5px] border cursor-pointer transition-colors ${
                  (draft.clothingPattern ?? 'solid') === pat.id
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                    : 'bg-gray-900 border-gray-800 text-gray-300 hover:border-gray-600'
                }`}
              >
                {pat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Section 2: Interactive Product Manipulation Configuration */}
      <div className="bg-gray-950/75 border border-gray-800/90 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h5 className="text-xs font-semibold text-white">
              Manipulação de Produtos pela Sofia
            </h5>
            <p className="text-[11px] text-gray-400">
              Escolha os objetos que a Sofia segura, gira e aproxima da câmera durante a apresentação.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-gray-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={draft.autoRingZoom}
              onChange={(e) => onChangeDraft({ ...draft, autoRingZoom: e.target.checked })}
              className="accent-cyan-400 cursor-pointer"
            />
            Zoom automático ao mostrar o anel
          </label>
        </div>

        {/* Selectable interactive prop pool */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">
          {ALL_LANDING_PROP_OPTIONS.map((opt) => {
            const active = draft.enabledProps.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => togglePropEnabled(opt.id)}
                className={`px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                    : 'bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-600 hover:text-gray-200'
                }`}
              >
                <div className="text-[11px] font-semibold truncate">{opt.shortLabel}</div>
                <div className="text-[10px] opacity-75 truncate">{opt.category}</div>
              </button>
            );
          })}
        </div>

        {/* Default object held on landing load */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-800/80">
          <span className="text-[11px] font-medium text-gray-300">
            Objeto inicial na mão da Sofia ao abrir a página:
          </span>
          <select
            value={draft.defaultProp}
            onChange={(e) =>
              onChangeDraft({ ...draft, defaultProp: e.target.value as LandingPropKind })
            }
            className="px-2.5 py-1 rounded-md bg-gray-900 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
          >
            <option value="none">Mãos Livres</option>
            {selectableDefaultProps.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* 3 Editable Interactive Product Cards linked to Sofia's hand manipulation */}
        <div className="pt-2 border-t border-gray-800/80 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-gray-200">
              Vitrine de Produtos Interativos (clique em um produto na página e a Sofia demonstra na mão)
            </span>
            <div className="flex items-center gap-1">
              {draft.products.map((prod, idx) => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => setEditingProductIdx(idx)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                    editingProductIdx === idx
                      ? 'bg-white text-gray-950 font-semibold'
                      : 'bg-gray-900 text-gray-300 hover:bg-gray-800'
                  }`}
                >
                  Produto 0{idx + 1}
                </button>
              ))}
            </div>
          </div>

          {activeProduct && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-gray-900/70 border border-gray-800 rounded-md p-3">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 block">Nome do Produto</label>
                <input
                  type="text"
                  value={activeProduct.name}
                  onChange={(e) =>
                    updateProductField(editingProductIdx, { name: e.target.value })
                  }
                  className="w-full px-2 py-1 rounded bg-gray-950 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 block">Preço / Condição</label>
                <input
                  type="text"
                  value={activeProduct.price}
                  onChange={(e) =>
                    updateProductField(editingProductIdx, { price: e.target.value })
                  }
                  className="w-full px-2 py-1 rounded bg-gray-950 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 block">Objeto que a Sofia segura</label>
                <select
                  value={activeProduct.prop}
                  onChange={(e) =>
                    updateProductField(editingProductIdx, {
                      prop: e.target.value as LandingPropKind,
                    })
                  }
                  className="w-full px-2 py-1 rounded bg-gray-950 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
                >
                  <option value="none">Mãos Livres</option>
                  {ALL_LANDING_PROP_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label className="text-[10px] text-gray-400 block">Descrição Curta no Card</label>
                <input
                  type="text"
                  value={activeProduct.description}
                  onChange={(e) =>
                    updateProductField(editingProductIdx, { description: e.target.value })
                  }
                  className="w-full px-2 py-1 rounded bg-gray-950 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label className="text-[10px] text-gray-400 block">
                  Fala da Sofia ao demonstrar este produto
                </label>
                <input
                  type="text"
                  value={activeProduct.sofiaPitch}
                  onChange={(e) =>
                    updateProductField(editingProductIdx, { sofiaPitch: e.target.value })
                  }
                  className="w-full px-2 py-1 rounded bg-gray-950 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved Custom Landing Pages */}
      {savedPages.length > 0 && (
        <div className="space-y-2 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block">
            Meus Projetos Salvos ({savedPages.length})
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {savedPages.map((item) => {
              const tSpec = CUSTOM_LANDING_THEMES[item.themeId] ?? CUSTOM_LANDING_THEMES['luxury-dark'];
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-gray-950 border border-gray-800"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: tSpec.accentHex }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{item.brand}</div>
                      <div className="text-[10px] text-gray-400 truncate">{item.segment}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeDraft(item)}
                      className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-[11px] text-gray-200 cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchLive(item)}
                      className="px-2 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-[11px] font-semibold text-gray-950 cursor-pointer"
                    >
                      Abrir
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSaved(item.id)}
                      aria-label={`Excluir ${item.brand}`}
                      className="px-1.5 py-1 rounded bg-gray-900 hover:bg-red-900/60 text-[11px] text-gray-400 hover:text-red-200 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
