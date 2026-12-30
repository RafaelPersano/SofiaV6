import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AgentStatus,
  AvatarConfig,
  BeautyMarkStyle,
  BodyPose,
  BodyType,
  ClothingAccessory,
  ClothingPattern,
  ClothingStyle,
  CustomLandingPageConfig,
  EarShape,
  EarSize,
  EarringStyle,
  EyebrowShape,
  EyelashStyle,
  EyeShape,
  FaceShape,
  HairStyle,
  LandingPropKind,
  LightDirection,
  MouthShape,
  NoseShape,
  Sentiment,
  SkinTexture,
  Voice,
} from '../types';
import { headScaleToRealism, realismToHeadScale } from '../utils/sportsRepertoire';
import { formatAvatarHeightMeters, getDefaultAvatarHeight } from '../utils/avatarModalities';
import Face, { isUserGreeting } from './Face';
import SportsSideView from './SportsSideView';
import {
  ALL_LANDING_PROP_OPTIONS,
  CUSTOM_LANDING_THEMES,
  DEFAULT_CUSTOM_LANDING_CONFIG,
  SofiaApplicationsCtaSection,
} from './LandingPageBuilder';

type IconProps = { className?: string };

const ArrowUpRight: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M7 7h10v10" />
    <path d="M7 17 17 7" />
  </svg>
);

const Check: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const Mic: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" x2="12" y1="19" y2="22" />
  </svg>
);

const MicOff: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="2" x2="22" y1="2" y2="22" />
    <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" />
    <path d="M5 10v2a7 7 0 0 0 12 5" />
    <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" />
    <path d="M9 9v3a3 3 0 0 0 5.12 2.12" />
    <line x1="12" x2="12" y1="19" y2="22" />
  </svg>
);

const Play: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <polygon points="6 3 20 12 6 21 6 3" />
  </svg>
);

const Send: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="m22 2-7 20-4-9-9-4Z" />
    <path d="M22 2 11 13" />
  </svg>
);

const Sparkles: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    <path d="M20 3v4" />
    <path d="M22 5h-4" />
    <path d="M4 17v2" />
    <path d="M5 18H3" />
  </svg>
);

const X: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const ClapperCut: React.FC<IconProps> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="2" y="6" width="15" height="12" rx="1.5" />
    <path d="m17 10 5-3v10l-5-3Z" />
  </svg>
);

const SunGlow: React.FC<IconProps> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m6.34 17.66-1.41 1.41" />
    <path d="m19.07 4.93-1.41 1.41" />
  </svg>
);

const SlidersIcon: React.FC<IconProps> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="4" x2="20" y1="21" y2="21" />
    <line x1="4" x2="20" y1="14" y2="14" />
    <line x1="4" x2="20" y1="7" y2="7" />
    <circle cx="9" cy="7" r="2" fill="currentColor" />
    <circle cx="15" cy="14" r="2" fill="currentColor" />
    <circle cx="11" cy="21" r="2" fill="currentColor" />
  </svg>
);

export interface LandingPageLiveContext {
  templateId: LandingTemplateId;
  brand: string;
  segment: string;
  systemPrompt: string;
  greetingPrompt: string;
}

export interface LandingLiveBridge {
  status: AgentStatus;
  sentiment: Sentiment;
  analyserRef: React.MutableRefObject<AnalyserNode | null>;
  outputAudioContextRef: React.MutableRefObject<AudioContext | null>;
  transcript: Array<{ speaker: 'user' | 'model'; text: string }>;
  partialTranscript: { speaker: 'user' | 'model'; text: string } | null;
  errorMessage: string;
  onToggleLive: (initialPrompt?: string) => void;
  onSendLiveMessage: (prompt: string) => void;
  onStopLive: () => void;
  onSyncLandingContext?: (ctx: LandingPageLiveContext | null) => void;
}

export type BuiltInLandingTemplateId = 'lumiere' | 'verona' | 'kinetic' | 'monolith' | 'solare';
export type LandingTemplateId = BuiltInLandingTemplateId | 'custom';

export interface LandingPageTemplateMeta {
  id: BuiltInLandingTemplateId;
  brand: string;
  segment: string;
  styleTag: string;
  headline: string;
  summary: string;
  imageUrl: string;
  imageAlt: string;
  accentHex: string;
  surfaceHex: string;
  inkHex: string;
  isDark: boolean;
  /** Curated outfit/lighting patch applied optionally so Sofia matches the editorial art direction */
  sofiaStylePatch: Partial<AvatarConfig>;
}

export const SOFIA_LANDING_TEMPLATES: LandingPageTemplateMeta[] = [
  {
    id: 'lumiere',
    brand: 'Maison Lumière',
    segment: 'Alta Joalheria · Sofia no Centro',
    styleTag: 'Parallax & Câmera Auto',
    headline: 'Alta joalheria guiada por presença viva, luz e proporção.',
    summary:
      'Galeria sensorial com a Sofia no centro da cena em parallax multicamadas, câmera automática contínua e curadoria ao vivo em ouro 18k e diamantes rastreáveis.',
    imageUrl: '/src/assets/images/lumiere_hero_gallery_1798401295398.jpg',
    imageAlt: 'Galeria arquitetônica em pedra escura e latão escovado com feixes de luz dourada simétricos',
    accentHex: '#D9B77A',
    surfaceHex: '#0A090C',
    inkHex: '#F6F2EA',
    isDark: true,
    sofiaStylePatch: {
      hairStyle: 'curtain-bangs',
      clothingStyle: 'off-shoulder',
      shirtColor: '#17151C',
      shirtSecondaryColor: '#D9B77A',
      bottomStyle: 'tailored',
      pantsColor: '#121016',
      footwearStyle: 'classic',
      earringStyle: 'pearl',
      lightDirection: 'left',
      lightBulbX: -0.68,
      lightBulbY: -0.42,
      lightIntensity: 1.08,
      faceShadingIntensity: 0.88,
      bodyShadowIntensity: 0.80,
      neckShadowOpacity: 0.42,
      skinTexture: 'dewy',
      skinTextureIntensity: 0.84,
      sceneMode: 'standing',
      modality: 'general',
      businessName: 'Maison Lumière',
    },
  },
  {
    id: 'verona',
    brand: 'Atelier Vérona',
    segment: 'Arquitetura & Residências',
    styleTag: 'Editorial Travertino',
    headline: 'Residências esculpidas em pedra natural, luz e silêncio.',
    summary:
      'Curadoria de casas autorais em travertino romano, madeira maciça e concreto aparente nos endereços mais reservados de São Paulo e do Rio.',
    imageUrl: '/src/assets/images/lp_verona_architecture_1798341870252.jpg',
    imageAlt: 'Pavilhão residencial em pedra travertino com espelho d’água e luz dourada de fim de tarde',
    accentHex: '#9A5B2F',
    surfaceHex: '#F5F3EE',
    inkHex: '#151412',
    isDark: false,
    sofiaStylePatch: {
      clothingStyle: 'blazer',
      shirtColor: '#C8B49A',
      shirtSecondaryColor: '#F4EBD9',
      bottomStyle: 'tailored',
      pantsColor: '#23272F',
      footwearStyle: 'classic',
      lightDirection: 'right',
      lightBulbX: 0.72,
      lightBulbY: -0.40,
      lightIntensity: 1.04,
      faceShadingIntensity: 0.86,
      bodyShadowIntensity: 0.80,
      neckShadowOpacity: 0.44,
      skinTexture: 'dewy',
      skinTextureIntensity: 0.74,
      sceneMode: 'standing',
      modality: 'general',
      businessName: 'Atelier Vérona',
    },
  },
  {
    id: 'kinetic',
    brand: 'Kinetic Lab',
    segment: 'Grand Tourer Elétrico GT-01',
    styleTag: 'Brutalismo Cinético',
    headline: '820 cavalos de torque instantâneo. 680 km de alcance real.',
    summary:
      'Engenharia elétrica de 800 volts, 0 a 100 km/h em 2,9 segundos e recarga ultrarrápida em 18 minutos com simulador interativo de viagem.',
    imageUrl: '/src/assets/images/lp_kinetic_mobility_1798341870091.jpg',
    imageAlt: 'Grand tourer elétrico grafite fosco estacionado em pavilhão brutalista de concreto ao entardecer',
    accentHex: '#BEF264',
    surfaceHex: '#0B0C0E',
    inkHex: '#F4F4F5',
    isDark: true,
    sofiaStylePatch: {
      clothingStyle: 'turtleneck',
      shirtColor: '#16181F',
      shirtSecondaryColor: '#E8ECEF',
      bottomStyle: 'tailored',
      pantsColor: '#1C2029',
      footwearStyle: 'boots',
      lightDirection: 'left',
      lightBulbX: -0.78,
      lightBulbY: -0.34,
      lightIntensity: 1.08,
      faceShadingIntensity: 0.90,
      bodyShadowIntensity: 0.84,
      neckShadowOpacity: 0.46,
      skinTexture: 'natural',
      skinTextureIntensity: 0.78,
      sceneMode: 'standing',
      modality: 'general',
      businessName: 'Kinetic Lab',
    },
  },
  {
    id: 'monolith',
    brand: 'Monolith Studio',
    segment: 'Design Industrial & Interiores',
    styleTag: 'Editorial Dark-Room',
    headline: 'Mobiliário monolítico e arquitetura feitos para durar décadas.',
    summary:
      'Peças estruturais em alumínio escovado, carvalho maciço e concreto aparente projetadas sob medida para residências, galerias e estúdios.',
    imageUrl: '/src/assets/images/lp_monolith_studio_1798341871686.jpg',
    imageAlt: 'Estúdio criativo minimalista em concreto aparente com mesa monolítica de alumínio escovado e carvalho',
    accentHex: '#E14424',
    surfaceHex: '#0E0E10',
    inkHex: '#F4F4F5',
    isDark: true,
    sofiaStylePatch: {
      clothingStyle: 'blazer',
      shirtColor: '#23272F',
      shirtSecondaryColor: '#F1F5F9',
      bottomStyle: 'jeans',
      pantsColor: '#1C2029',
      footwearStyle: 'classic',
      lightDirection: 'left',
      lightBulbX: -0.82,
      lightBulbY: -0.26,
      lightIntensity: 1.02,
      faceShadingIntensity: 0.92,
      bodyShadowIntensity: 0.88,
      neckShadowOpacity: 0.48,
      skinTexture: 'textured',
      skinTextureIntensity: 0.68,
      sceneMode: 'standing',
      modality: 'general',
      businessName: 'Monolith Studio',
    },
  },
  {
    id: 'solare',
    brand: 'Solaré Botânica',
    segment: 'Skincare & Ciência Botânica',
    styleTag: 'Botânica Solar',
    headline: 'Alta concentração botânica com eficácia clínica comprovada.',
    summary:
      'Fórmulas limpas com camu-camu estabilizado, ácido poliglutâmico e ceramidas vegetais criadas para luminosidade e barreira cutânea.',
    imageUrl: '/src/assets/images/lp_solare_botanical_1798341872419.jpg',
    imageAlt: 'Três frascos de sérum botânico em vidro âmbar fosco sobre placas de travertino sob luz da manhã',
    accentHex: '#1F4E3D',
    surfaceHex: '#FAF9F6',
    inkHex: '#1C1917',
    isDark: false,
    sofiaStylePatch: {
      clothingStyle: 'off-shoulder',
      shirtColor: '#F3EAE0',
      shirtSecondaryColor: '#4D6B53',
      bottomStyle: 'tailored',
      pantsColor: '#9F8E7B',
      footwearStyle: 'classic',
      lightDirection: 'right',
      lightBulbX: 0.66,
      lightBulbY: -0.46,
      lightIntensity: 1.06,
      faceShadingIntensity: 0.82,
      bodyShadowIntensity: 0.74,
      neckShadowOpacity: 0.38,
      skinTexture: 'dewy',
      skinTextureIntensity: 0.88,
      sceneMode: 'standing',
      modality: 'general',
      businessName: 'Solaré Botânica',
    },
  },
];

const LANDING_STRICT_CONTEXTS: Record<BuiltInLandingTemplateId, LandingPageLiveContext> = {
  lumiere: {
    templateId: 'lumiere',
    brand: 'Maison Lumière',
    segment: 'Alta Joalheria Autoral, Gemologia & Galeria Sensorial',
    systemPrompt: `Marca: Maison Lumière — Alta Joalheria Autoral & Galeria Sensorial (Alameda Gabriel Monteiro da Silva, 1180 · Jardins · São Paulo).
Proposta: Peças arquitetônicas em ouro 18k escovado reciclado e gemas naturais rastreáveis com certificação GIA, apresentadas em atendimento privado guiado ao vivo pela Sofia.
Coleção oficial 2026:
1) Anel Solitaire Émeraude — Ouro 18k escovado à mão com diamante lapidação esmeralda de 2,40 ct (cor E, pureza VVS1, GIA) · R$ 118.000 · Edição de 12 unidades numeradas por ano.
2) Colar Rivière Lumière — 48 diamantes baguette em cravação invisível com articulação anatômica de caimento fluido · R$ 164.000 · Produção sob medida em 21 dias.
3) Brincos Arquitetura 18k — Par escultural em ouro champanhe acetinado com turmalinas Paraíba brasileiras lapidadas a mão · R$ 62.000 · Peso equilibrado de 4,8 g por peça.
Diferenciais: Rastreabilidade completa de origem das gemas, entrega segurada em 48h para peças de acervo, certificado GIA + garantia vitalícia de cravação e polimento acetinado no atelier.
Debates da página: diamante natural rastreável com certificado GIA vs diamante cultivado em laboratório; acabamento acetinado escovado atemporal vs brilho espelhado tradicional; alta joalheria sob medida em tiragem numerada vs coleções sazonais.`,
    greetingPrompt:
      'Cumprimente o visitante com elegância em 1 ou 2 frases como Sofia, diretora gemóloga da Maison Lumière no centro da galeria, e pergunte qual criação da coleção 2026 (Anel Solitaire Émeraude, Colar Rivière Lumière ou Brincos Arquitetura 18k) ele gostaria de conhecer em detalhes.',
  },
  verona: {
    templateId: 'verona',
    brand: 'Atelier Vérona',
    segment: 'Arquitetura Residencial Autoral & Imóveis de Alto Padrão',
    systemPrompt: `Marca: Atelier Vérona — Arquitetura Residencial Autoral (São Paulo & Rio de Janeiro, Coleção 2026). Endereço: Av. Europa, 840 · Jardins · São Paulo.
Proposta: Residências esculpidas em travertino romano natural, carvalho maciço certificado, concreto aparente moldado in loco e jardins maduros, prontas para morar com privacidade absoluta.
Acervo oficial da página:
1) Pavilhão Jardins — 680 m² · Travertino Romano · São Paulo · R$ 18,4 milhões (térreo em um único pavimento ao redor do espelho d’água).
2) Casa Alto da Boa Vista — 920 m² · Concreto e Carvalho · São Paulo · R$ 24,9 milhões (galeria de arte climatizada e jardim assinado).
3) Cobertura Arpoador — 510 m² · Vista 270° Oceano · Rio de Janeiro · R$ 21,2 milhões (pé-direito duplo voltado para o pôr do sol no mar).
Indicadores: 18 obras entregues nos Jardins, Alto da Boa Vista e Arpoador; 100% materiais naturais e esquadrias acústicas sob medida; limite de 3 projetos por ano; +32% valorização média em revenda.
Filosofia: estudo solar e ventilação com brises móveis, matéria-prima selecionada na origem e entrega pronta com paisagismo maduro.
Debates da página: minimalismo em pedra natural vs arquitetura clássica ornamentada; comprar na planta vs residência pronta; casa térrea integrada ao jardim vs cobertura panorâmica.`,
    greetingPrompt:
      'Cumprimente o visitante em 1 ou 2 frases elegantes como Sofia, arquiteta e curadora do Atelier Vérona, e pergunte qual residência da coleção (Pavilhão Jardins, Casa Alto da Boa Vista ou Cobertura Arpoador) ou tema de arquitetura ele quer explorar.',
  },
  kinetic: {
    templateId: 'kinetic',
    brand: 'Kinetic Lab',
    segment: 'Grand Tourer Elétrico GT-01 & Engenharia Automotiva 800V',
    systemPrompt: `Marca: Kinetic Lab Mobility — Lançamento do Grand Tourer Elétrico GT-01 (Pista de Testes em Indaiatuba & São Paulo).
Ficha técnica oficial do GT-01:
- Potência: 820 cv com tração integral dual-motor e vetorização independente de torque nas quatro rodas.
- Aceleração: 0 a 100 km/h em 2,9 segundos.
- Autonomia real: 680 km (WLTP).
- Arquitetura elétrica: 800 Volts com recarga ultrarrápida de 10% a 80% em 18 minutos (+400 km recuperados).
- Chassi em alumínio aeroespacial e gestão térmica líquida ativa por célula.
- Garantia da bateria: 8 anos ou 200 mil km mantendo mais de 85% de saúde.
- Simulador de viagem: até 600 km direto sem paradas; acima disso 1 parada de 18 min em carregador 800V; custo estimado de energia ~R$ 0,24/km e economia de ~R$ 1,14/km frente a um esportivo V8.
Debates da página: grand tourer elétrico de 820 cv vs motor V8 a combustão; 680 km de autonomia nas estradas brasileiras; durabilidade da bateria de 800V após 8 anos.`,
    greetingPrompt:
      'Cumprimente o visitante com energia em 1 ou 2 frases como Sofia, engenheira de produto da Kinetic Lab especializada no GT-01 elétrico de 820 cavalos, e convide-o a tirar dúvidas técnicas ou simular uma viagem.',
  },
  monolith: {
    templateId: 'monolith',
    brand: 'Monolith Studio',
    segment: 'Design Industrial, Mobiliário Monolítico & Arquitetura de Interiores',
    systemPrompt: `Marca: Monolith Studio — Design Industrial & Arquitetura de Interiores (São Paulo & Lisboa, contato@monolith.studio).
Proposta: Mobiliário monolítico estrutural e espaços minimalistas feitos para durar décadas.
Capítulos oficiais da página:
01. Alumínio Escovado & Aço Bruto — chapas estruturais dobradas a frio sem soldas nem parafusos aparentes, tratadas para desenvolver pátina natural; garantia estrutural vitalícia e tiragem numerada.
02. Carvalho Maciço & Pedra Natural — pranchas de carvalho europeu certificado secas em estufa combinadas com blocos maciços de basalto e concreto arquitetônico pigmentado; 100% matéria-prima maciça, zero laminados sintéticos.
03. Arquitetura de Interiores — projetos espaciais para residências, galerias e estúdios criativos onde luz natural rasante, proporção e acústica definem o silêncio do ambiente; 42 espaços assinados entre São Paulo e Lisboa.
Atelier sob encomenda: retorno em até 24h úteis com estudo de medidas, amostras de metal e madeira e cronograma de marcenaria.
Debates da página: minimalismo brutalista em concreto vs interiores ornamentados; mobiliário autoral eterno vs decoração descartável de tendência; materiais brutos que ganham pátina vs acabamentos sintéticos.`,
    greetingPrompt:
      'Cumprimente o visitante em 1 ou 2 frases sofisticadas como Sofia, diretora de design industrial do Monolith Studio, e pergunte se ele quer explorar nossas peças em alumínio escovado e carvalho maciço ou um projeto de interiores.',
  },
  solare: {
    templateId: 'solare',
    brand: 'Solaré Botânica',
    segment: 'Skincare Botânico Brasileiro & Ciência da Barreira Cutânea',
    systemPrompt: `Marca: Solaré Botânica — Skincare Botânico Brasileiro dermatologicamente testado com fórmulas limpas (Rua Oscar Freire, 412 · São Paulo).
Proposta: Alta concentração botânica estabilizada em laboratório com eficácia clínica comprovada, 0% fragrância sintética ou parabenos.
Protocolos oficiais de 60 dias:
1) Hidratação Profunda — Sérum Âmbar 01 (Ácido Poliglutâmico + Esqualano de Oliva) · R$ 340 (aplicar 3 gotas sobre a pele úmida após a limpeza matinal).
2) Luminosidade Diária — Vitamina C Estabilizada 15% + Extrato de Camu-Camu · R$ 385 (devolve viço em 14 dias sem sensibilizar).
3) Barreira Urbana — Elixir Barreira (Niacinamida 8% + Ceramidas Botânicas + Eucalipto Azul) · R$ 360 (sela hidratação e acalma vermelhidão na primeira semana).
Estudos clínicos: 94% mais luminosidade em 14 dias com Camu-Camu 15%; 72h de hidratação contínua de barreira sem obstruir poros; 0% fragrância sintética ou parabenos.
Debates da página: ritual minimalista de 3 passos vs rotina de 10 etapas; ativos botânicos estabilizados vs fórmulas 100% sintéticas; esfoliação química frequente vs proteção diária da barreira cutânea.`,
    greetingPrompt:
      'Cumprimente o visitante de forma acolhedora em 1 ou 2 frases como Sofia, especialista em formulação da Solaré Botânica, e pergunte qual é a prioridade da pele dele hoje (hidratação profunda, luminosidade ou barreira urbana).',
  },
};

interface LandingDebateTopic {
  id: string;
  index: string;
  question: string;
  sofiaThesis: string;
  counterThesis: string;
  openPrompt: string;
  counterPrompt: string;
  practicalPrompt: string;
}

const LANDING_DEBATES: Record<BuiltInLandingTemplateId, { heading: string; subtitle: string; topics: LandingDebateTopic[] }> = {
  lumiere: {
    heading: 'Debate ao vivo sobre alta joalheria, gemas e desenho atemporal',
    subtitle:
      'Escolha uma provocação abaixo para conversar ao vivo com a Sofia sobre gemologia, acabamento em ouro 18k e valor de acervo.',
    topics: [
      {
        id: 'lumiere-d1',
        index: '01.',
        question: 'Diamante natural rastreável com certificado GIA ou cultivado em laboratório?',
        sofiaThesis:
          'O diamante natural rastreável guarda raridade geológica irrepetível e preserva liquidez de acervo entre gerações — algo que uma pedra produzida em escala industrial não replica.',
        counterThesis:
          'O cultivado entrega mesma dureza óptica por uma fração do preço, liberando orçamento para design mais ousado.',
        openPrompt:
          'Como Sofia da Maison Lumière, apresente em 2 ou 3 frases naturais por que um diamante natural rastreável com certificado GIA conserva raridade e valor patrimonial ao longo das décadas, e pergunte o que o visitante valoriza mais ao escolher uma joia.',
        counterPrompt:
          'Como Sofia da Maison Lumière, o visitante defendeu diamantes de laboratório pelo custo-benefício. Responda com elegância reconhecendo o apelo visual, mas explicando em 2 ou 3 frases a diferença de raridade geológica e preservação patrimonial no tempo.',
        practicalPrompt:
          'Como Sofia da Maison Lumière, use o Anel Solitaire Émeraude de 2,40 ct (cor E, VVS1, GIA) como exemplo concreto em 2 frases de como a procedência certificada valoriza a peça.',
      },
      {
        id: 'lumiere-d2',
        index: '02.',
        question: 'Ouro 18k escovado acetinado envelhece melhor que o polimento espelhado?',
        sofiaThesis:
          'O acabamento escovado à mão difunde a luz com suavidade, destaca o brilho da gema sem competir com ela e absorve micro-marcas do uso diário com naturalidade.',
        counterThesis:
          'O polimento espelhado chama mais atenção à distância e carrega o brilho clássico que muitos esperam da joalheria.',
        openPrompt:
          'Como Sofia da Maison Lumière, explique em 2 ou 3 frases por que o ouro 18k champanhe escovado à mão cria contraste arquitetônico com a lapidação esmeralda e pergunte qual acabamento o visitante prefere.',
        counterPrompt:
          'Como Sofia da Maison Lumière, o visitante prefere ouro com brilho espelhado. Responda com gentileza em 2 ou 3 frases mostrando quando combinamos chanfros polidos internos com a face externa acetinada.',
        practicalPrompt:
          'Como Sofia da Maison Lumière, dê um exemplo prático em 2 frases da manutenção vitalícia de polimento acetinado inclusa nas peças do atelier.',
      },
      {
        id: 'lumiere-d3',
        index: '03.',
        question: 'Tiragem numerada sob medida ou coleções sazonais de vitrine?',
        sofiaThesis:
          'Produzir apenas 12 peças numeradas por modelo permite calibrar proporção, peso e cravação para cada mão ou rosto — transformando a joia em assinatura pessoal.',
        counterThesis:
          'Coleções prontas em vitrine permitem levar a peça na hora sem aguardar ajuste ou produção artesanal.',
        openPrompt:
          'Como Sofia da Maison Lumière, defenda em 2 ou 3 frases o valor da tiragem numerada de 12 unidades por ano e pergunte se o visitante prefere acervo imediato ou criação sob medida.',
        counterPrompt:
          'Como Sofia da Maison Lumière, o visitante prefere pronta-entrega imediata. Explique em 2 ou 3 frases que mantemos peças numeradas prontas com entrega segurada em 48h além do serviço sob medida em 21 dias.',
        practicalPrompt:
          'Como Sofia da Maison Lumière, explique em 2 frases como funciona o ajuste anatômico do Colar Rivière Lumière e dos Brincos Arquitetura de 4,8 g.',
      },
    ],
  },
  verona: {
    heading: 'Debate ao vivo sobre arquitetura e residências de alto padrão',
    subtitle:
      'Escolha uma tese de arquitetura abaixo para debater por voz com a Sofia — concorde, provoque ou peça exemplos concretos de projeto.',
    topics: [
      {
        id: 'verona-d1',
        index: '01.',
        question: 'Minimalismo em pedra natural ou arquitetura clássica ornamentada?',
        sofiaThesis:
          'Materiais honestos como travertino, madeira maciça e luz natural envelhecem com nobreza; excessos decorativos datam o imóvel em poucos anos.',
        counterThesis:
          'Muitos proprietários sentem que o minimalismo fica frio e preferem molduras clássicas mais acolhedoras.',
        openPrompt:
          'Você é a Sofia, arquiteta e curadora residencial do Atelier Vérona. Fale estritamente sobre arquitetura residencial. Inicie um debate elegante sobre "Minimalismo em pedra natural versus arquitetura clássica ornamentada" em 2 frases e pergunte qual estilo o visitante prefere morar.',
        counterPrompt:
          'Como Sofia, arquiteta do Atelier Vérona, o visitante discordou e disse que o minimalismo pode parecer frio perto do estilo clássico. Rebata usando apenas argumentos de arquitetura, luz natural e textura de pedra e madeira em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia do Atelier Vérona, dê um exemplo prático de como o travertino bruto, o carvalho e o espelho d’água trazem acolhimento térmico e visual sem ornamentos excessivos, em até 2 frases.',
      },
      {
        id: 'verona-d2',
        index: '02.',
        question: 'Comprar na planta para personalizar ou escolher uma residência pronta?',
        sofiaThesis:
          'Em imóveis acima de R$ 15 milhões, sentir a insolação real da sala, a acústica e o acabamento executado elimina três anos de obra e imprevistos.',
        counterThesis:
          'Construir ou comprar na planta permite desenhar cada ambiente sob medida e capturar valorização durante a obra.',
        openPrompt:
          'Você é a Sofia do Atelier Vérona debatendo estritamente sobre mercado imobiliário residencial: "Comprar na planta versus residência autoral pronta". Apresente sua tese em 2 frases objetivas e pergunte o que pesa mais para o visitante.',
        counterPrompt:
          'Como Sofia do Atelier Vérona, o visitante argumentou que comprar na planta permite personalizar tudo e pagar menos. Responda com equilíbrio sobre prazo de obra, insolação real e valorização imobiliária em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia do Atelier Vérona, traga um exemplo prático comparando 36 meses de obra nos Jardins versus mudar-se imediatamente para uma casa pronta com paisagismo maduro, em até 2 frases.',
      },
      {
        id: 'verona-d3',
        index: '03.',
        question: 'Casa térrea integrada ao jardim ou cobertura panorâmica nas alturas?',
        sofiaThesis:
          'Viver em um único pavimento cercado por árvores adultas e espelho d’água traz silêncio e conexão direta com a natureza impossíveis no 25º andar.',
        counterThesis:
          'Uma cobertura com vista 270° oferece horizonte aberto, brisa constante e segurança máxima em condomínio vertical.',
        openPrompt:
          'Você é a Sofia do Atelier Vérona debatendo estritamente sobre estilo de moradia: "Casa térrea integrada ao jardim versus cobertura panorâmica". Defenda a casa térrea em 2 frases e pergunte onde o visitante prefere morar.',
        counterPrompt:
          'Como Sofia do Atelier Vérona, o visitante defendeu que a vista panorâmica e a segurança de uma cobertura superam uma casa térrea. Responda comparando arquitetura horizontal, privacidade e qualidade espacial em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia do Atelier Vérona, compare na prática o cotidiano no Pavilhão Jardins (térreo de 680 m² com jardim) versus a Cobertura Arpoador (510 m² frente mar), em até 2 frases.',
      },
    ],
  },
  kinetic: {
    heading: 'Debate técnico ao vivo sobre o GT-01 e mobilidade elétrica',
    subtitle:
      'Converse com a Sofia sobre performance, engenharia de 800 volts, baterias e viagens de longa distância no Brasil.',
    topics: [
      {
        id: 'kinetic-d1',
        index: '01.',
        question: 'Grand tourer elétrico de 820 cv ou motor V8 a combustão?',
        sofiaThesis:
          'Torque instantâneo de 0 a 100 km/h em 2,9s e centro de gravidade colado no chão entregam física superior — o ronco é nostalgia, não eficiência.',
        counterThesis:
          'Sem som mecânico, troca de marchas e vibração do motor, um esportivo perde metade da emoção ao volante.',
        openPrompt:
          'Você é a Sofia, engenheira de produto da Kinetic Lab. Fale estritamente sobre carros e engenharia automotiva. Abra um debate sobre "Grand tourer elétrico de 820 cv versus V8 a combustão" em 2 frases técnicas e pergunte de que lado o visitante está.',
        counterPrompt:
          'Como Sofia, engenheira da Kinetic Lab, o visitante disse que sem ronco de V8 e câmbio mecânico falta emoção. Rebata com física de chassi, distribuição de peso e vetorização de torque em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia da Kinetic Lab, dê um exemplo prático da diferença de retomada de 80 a 120 km/h e estabilidade em curva entre o GT-01 elétrico dual-motor e um V8 biturbo, em até 2 frases.',
      },
      {
        id: 'kinetic-d2',
        index: '02.',
        question: '680 km de autonomia resolvem de verdade as estradas brasileiras?',
        sofiaThesis:
          'Com arquitetura 800V, uma parada de 18 minutos para um café devolve mais de 400 km de alcance — hoje a ansiedade é mais hábito antigo do que limitação real.',
        counterThesis:
          'Fora do eixo São Paulo–Rio ainda faltam eletropostos ultrarrápidos confiáveis para viajar sem planejamento.',
        openPrompt:
          'Você é a Sofia da Kinetic Lab debatendo estritamente sobre carros elétricos em rodovias brasileiras: "680 km de autonomia já resolvem viagens longas no Brasil?". Apresente sua tese em 2 frases e pergunte qual estrada o visitante costuma fazer.',
        counterPrompt:
          'Como Sofia da Kinetic Lab, o visitante questionou a rede de recarga fora das grandes capitais. Responda com honestidade técnica sobre rotas, carregadores rápidos e autonomia real de estrada em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia da Kinetic Lab, exemplifique uma viagem real São Paulo–Rio de Janeiro ou São Paulo–Florianópolis no GT-01 com tempo exato de parada em carregador 800V, em até 2 frases.',
      },
      {
        id: 'kinetic-d3',
        index: '03.',
        question: 'Bateria de 800V aguenta 8 anos de uso intenso sem perder fôlego?',
        sofiaThesis:
          'Com gestão térmica líquida ativa por célula e química de alta ciclagem, o conjunto mantém mais de 85% de saúde mesmo após 200 mil quilômetros.',
        counterThesis:
          'Muita gente teme a degradação da bateria após alguns anos e o impacto disso no valor de revenda do esportivo.',
        openPrompt:
          'Você é a Sofia da Kinetic Lab debatendo estritamente sobre durabilidade de baterias automotivas de 800V. Defenda a longevidade das baterias do GT-01 em 2 frases e pergunte qual é a maior dúvida técnica do visitante.',
        counterPrompt:
          'Como Sofia da Kinetic Lab, o visitante demonstrou receio sobre degradação de bateria e revenda depois de 5 anos. Responda com engenharia de resfriamento líquido e garantia de 8 anos em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia da Kinetic Lab, compare em 2 frases o custo de revisões e desgaste mecânico de um conjunto elétrico de 800V ao longo de 100 mil km frente a um motor a combustão de alta potência.',
      },
    ],
  },
  monolith: {
    heading: 'Debate ao vivo sobre design industrial e arquitetura de interiores',
    subtitle:
      'Debata com a Sofia sobre brutalismo, mobiliário autoral em alumínio e madeira maciça e a longevidade dos materiais brutos.',
    topics: [
      {
        id: 'monolith-d1',
        index: '01.',
        question: 'Minimalismo brutalista em concreto ou interiores cheios de textura?',
        sofiaThesis:
          'Quando concreto aparente, luz rasante e proporção arquitetônica são bem resolvidos, o silêncio visual acalma a mente e valoriza cada objeto escolhido.',
        counterThesis:
          'Ambientes minimalistas demais podem parecer galerias impessoais onde falta calor humano no dia a dia.',
        openPrompt:
          'Você é a Sofia, diretora de design industrial do Monolith Studio. Fale estritamente sobre design de interiores e arquitetura brutalista. Inicie um debate sobre "Minimalismo em concreto aparente versus interiores altamente ornamentados" em 2 frases e pergunte o que o visitante prefere.',
        counterPrompt:
          'Como Sofia do Monolith Studio, o visitante argumentou que o minimalismo em concreto parece frio e impessoal. Rebata explicando como madeira de carvalho, acústica e iluminação quente equilibram o concreto, em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia do Monolith Studio, dê um exemplo prático de como combinar uma mesa monolítica de alumínio escovado com piso de carvalho natural transforma um estúdio em um espaço acolhedor, em até 2 frases.',
      },
      {
        id: 'monolith-d2',
        index: '02.',
        question: 'Investir em mobiliário autoral eterno ou renovar a cada tendência?',
        sofiaThesis:
          'Uma mesa estrutural de alumínio e carvalho maciço atravessa gerações e valoriza com o tempo; móveis descartáveis custam caro duas vezes e viram entulho.',
        counterThesis:
          'Tendências mudam rápido e muitas pessoas preferem gastar menos para redecorar o espaço a cada poucos anos.',
        openPrompt:
          'Você é a Sofia do Monolith Studio debatendo estritamente sobre mobiliário e design industrial: "Peças autorais feitas para durar décadas versus decoração descartável de tendência". Apresente sua tese em 2 frases e pergunte a visão do visitante.',
        counterPrompt:
          'Como Sofia do Monolith Studio, o visitante disse que gosta de renovar a decoração com frequência sem investir tanto em uma única peça. Responda defendendo atemporalidade estrutural e peças-âncora em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia do Monolith Studio, dê um exemplo prático de como uma peça central neutra em alumínio e pedra permite mudar quadros, luz e tapetes ao redor sem jamais precisar trocar o mobiliário principal, em até 2 frases.',
      },
      {
        id: 'monolith-d3',
        index: '03.',
        question: 'Materiais brutos que ganham pátina ou acabamentos sintéticos perfeitos?',
        sofiaThesis:
          'Aço escovado, pedra fosca e madeira natural registram a história do espaço com autenticidade; superfícies plásticas apenas riscam e envelhecem mal.',
        counterThesis:
          'Materiais sintéticos de alta tecnologia resistem melhor a manchas e exigem quase zero manutenção.',
        openPrompt:
          'Você é a Sofia do Monolith Studio debatendo estritamente sobre materiais no design industrial: "Materiais naturais que ganham pátina versus acabamentos sintéticos sem manutenção". Defenda a matéria bruta em 2 frases e pergunte o que o visitante prefere.',
        counterPrompt:
          'Como Sofia do Monolith Studio, o visitante defendeu superfícies sintéticas pela praticidade contra manchas. Responda comparando tato, reparabilidade e envelhecimento nobre da madeira e do metal em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia do Monolith Studio, explique em 2 frases como uma prancha de carvalho maciço pode ser lixada e renovada após 15 anos de uso, enquanto um laminado sintético precisa ser descartado.',
      },
    ],
  },
  solare: {
    heading: 'Debate ao vivo sobre ciência botânica e cuidados com a pele',
    subtitle:
      'Tire dúvidas e debata mitos do skincare moderno diretamente com a Sofia, especialista em formulação da Solaré.',
    topics: [
      {
        id: 'solare-d1',
        index: '01.',
        question: 'Ritual minimalista de 3 passos ou rotina completa de 10 etapas?',
        sofiaThesis:
          'Mais camadas não significam pele melhor: misturar dez fórmulas sobrecarrega a barreira cutânea. Três ativos concentrados e consistentes entregam resultado visível em 14 dias.',
        counterThesis:
          'Rotinas em múltiplas camadas permitem tratar hidratação, manchas e firmeza ao mesmo tempo.',
        openPrompt:
          'Você é a Sofia, especialista em skincare da Solaré Botânica. Fale estritamente sobre cuidados com a pele e dermatologia cosmética. Abra um debate sobre "Rotina de 3 passos versus rotina de 10 etapas" em 2 frases e pergunte quantos passos o visitante usa hoje.',
        counterPrompt:
          'Como Sofia da Solaré Botânica, o visitante defendeu que rotinas longas tratam vários objetivos ao mesmo tempo. Responda com embasamento sobre permeação de ativos e sobrecarga da barreira cutânea em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia da Solaré Botânica, dê um exemplo prático de rotina de 3 passos (limpeza suave, sérum antioxidante e proteção de barreira) que substitui 8 frascos sem perder eficácia, em até 2 frases.',
      },
      {
        id: 'solare-d2',
        index: '02.',
        question: 'Ativos botânicos estabilizados entregam o mesmo resultado que sintéticos?',
        sofiaThesis:
          'Quando estabilizados em laboratório — como o extrato de Camu-Camu rico em vitamina C e ceramidas vegetais — entregam potência clínica com muito menos irritação.',
        counterThesis:
          'Cosméticos naturais costumam ser suaves demais para entregar mudanças rápidas em manchas ou linhas finas.',
        openPrompt:
          'Você é a Sofia da Solaré Botânica debatendo estritamente sobre ingredientes de skincare: "Ativos botânicos estabilizados versus fórmulas 100% sintéticas". Apresente sua visão em 2 frases e pergunte se o visitante já teve sensibilidade com ácidos fortes.',
        counterPrompt:
          'Como Sofia da Solaré Botânica, o visitante disse que produtos botânicos são fracos comparados a ácidos sintéticos. Rebata explicando biotecnologia de extração e biodisponibilidade na pele em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia da Solaré Botânica, dê um exemplo prático comparando a tolerância da pele sensível ao Camu-Camu estabilizado versus ácido ascórbico puro em pH muito baixo, em até 2 frases.',
      },
      {
        id: 'solare-d3',
        index: '03.',
        question: 'Esfoliação química frequente ou proteção diária da barreira cutânea?',
        sofiaThesis:
          'Esfoliar demais afina a camada protetora, provoca efeito rebote e sensibilidade; uma barreira íntegra com ceramidas e niacinamida já devolve viço naturalmente.',
        counterThesis:
          'Ácidos esfoliantes aceleram a renovação celular e deixam a textura da pele lisa muito mais rápido.',
        openPrompt:
          'Você é a Sofia da Solaré Botânica debatendo estritamente sobre dermatologia cosmética: "Esfoliação química frequente versus preservação da barreira cutânea". Defenda o cuidado com a barreira em 2 frases e pergunte como a pele do visitante reage a ácidos.',
        counterPrompt:
          'Como Sofia da Solaré Botânica, o visitante disse que gosta de ácidos esfoliantes pelo efeito rápido de pele lisa. Responda explicando o equilíbrio entre renovação pontual e proteção da barreira lipídica em 2 ou 3 frases.',
        practicalPrompt:
          'Como Sofia da Solaré Botânica, explique em 2 frases por que combinar esqualano de oliva e ceramidas botânicas reduz vermelhidão e devolve brilho natural sem precisar descamar a pele.',
      },
    ],
  },
};

interface SofiaLandingShowcaseProps {
  isOpen: boolean;
  initialTemplateId: LandingTemplateId;
  initialProp?: LandingPropKind | null;
  initialProductIdx?: number;
  baseConfig: AvatarConfig;
  customLandingConfig?: CustomLandingPageConfig | null;
  liveBridge?: LandingLiveBridge;
  onClose: () => void;
  onApplyStyleToSofia: (patch: Partial<AvatarConfig>, label: string) => void;
  onUpdateSofiaConfig?: (patch: Partial<AvatarConfig>) => void;
  onRequestCreateLanding?: (presetId?: string) => void;
}

interface ResilientPhotoProps {
  src: string;
  alt: string;
  fallbackBg: string;
  fallbackTitle: string;
  className?: string;
}

const ResilientEditorialPhoto: React.FC<ResilientPhotoProps> = ({
  src,
  alt,
  fallbackBg,
  fallbackTitle,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        className={`flex items-end p-6 ${className}`}
        style={{ background: fallbackBg }}
        role="img"
        aria-label={alt}
      >
        <span className="text-sm font-medium opacity-75">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

type LandingCameraCut = 'full' | 'medium' | 'bust' | 'close' | 'ring-zoom';
type LandingSkinMood = 'studio' | 'dewy' | 'dramatic';
type LandingConfigTab = 'face' | 'nose-mouth' | 'eyes' | 'hair-skin' | 'body' | 'clothing';

interface CameraCutSpec {
  id: LandingCameraCut;
  label: string;
  cameraHeight: number;
  scale: number;
  translateX?: number;
  translateY: number;
  vignetteOpacity: number;
  rimBoost: number;
}

const LANDING_CAMERA_CUTS: CameraCutSpec[] = [
  {
    id: 'full',
    label: 'Inteiro',
    cameraHeight: 1,
    scale: 1,
    translateX: 0,
    translateY: 0,
    vignetteOpacity: 0.22,
    rimBoost: 0.85,
  },
  {
    id: 'medium',
    label: 'Meio',
    cameraHeight: 0.54,
    scale: 1.02,
    translateX: 0,
    translateY: -18,
    vignetteOpacity: 0.30,
    rimBoost: 1.0,
  },
  {
    id: 'bust',
    label: 'Busto',
    cameraHeight: 0.24,
    scale: 1.03,
    translateX: 0,
    translateY: -36,
    vignetteOpacity: 0.38,
    rimBoost: 1.15,
  },
  {
    id: 'close',
    label: 'Close',
    cameraHeight: 0.02,
    scale: 1.04,
    translateX: 0,
    translateY: -58,
    vignetteOpacity: 0.46,
    rimBoost: 1.28,
  },
  {
    id: 'ring-zoom',
    label: 'Zoom Anel',
    cameraHeight: 0.28,
    scale: 1.46,
    translateX: -24,
    translateY: -64,
    vignetteOpacity: 0.44,
    rimBoost: 1.32,
  },
];

interface StageLightingSpec {
  backdrop: string;
  keyBeam: string;
  rimHalo: string;
  specularSweep: string;
  floorPlane: string;
  castShadowOffsetX: number;
  castShadowColor: string;
  avatarDropShadow: string;
}

const LANDING_STAGE_LIGHTING: Record<BuiltInLandingTemplateId, StageLightingSpec> = {
  lumiere: {
    backdrop:
      'radial-gradient(ellipse 78% 72% at 50% 24%, rgba(44, 36, 26, 0.72) 0%, rgba(16, 14, 19, 0.82) 52%, rgba(9, 8, 12, 0.94) 100%)',
    keyBeam:
      'linear-gradient(142deg, transparent 18%, rgba(240, 212, 162, 0.24) 48%, rgba(217, 183, 122, 0.12) 72%, transparent 94%)',
    rimHalo:
      'radial-gradient(ellipse 52% 56% at 50% 34%, rgba(242, 216, 166, 0.34) 0%, rgba(217, 183, 122, 0.14) 50%, transparent 78%)',
    specularSweep:
      'linear-gradient(118deg, transparent 34%, rgba(248, 232, 198, 0.32) 50%, transparent 66%)',
    floorPlane:
      'linear-gradient(to top, rgba(6, 5, 8, 0.78) 0%, rgba(36, 28, 20, 0.24) 52%, transparent 100%)',
    castShadowOffsetX: 18,
    castShadowColor: 'rgba(0, 0, 0, 0.68)',
    avatarDropShadow: 'drop-shadow(10px 14px 26px rgba(0, 0, 0, 0.62))',
  },
  verona: {
    backdrop:
      'radial-gradient(ellipse 84% 72% at 78% 18%, #FAF3E5 0%, #EAE1D1 46%, #D7CCB9 100%)',
    keyBeam:
      'linear-gradient(128deg, transparent 22%, rgba(255, 245, 224, 0.52) 56%, rgba(255, 232, 194, 0.24) 76%, transparent 96%)',
    rimHalo:
      'radial-gradient(ellipse 46% 52% at 54% 34%, rgba(255, 248, 232, 0.72) 0%, rgba(214, 168, 122, 0.20) 54%, transparent 78%)',
    specularSweep:
      'linear-gradient(112deg, transparent 36%, rgba(255, 250, 238, 0.44) 50%, transparent 64%)',
    floorPlane:
      'linear-gradient(to top, rgba(132, 114, 92, 0.26) 0%, rgba(164, 147, 124, 0.08) 52%, transparent 100%)',
    castShadowOffsetX: -24,
    castShadowColor: 'rgba(66, 48, 34, 0.34)',
    avatarDropShadow: 'drop-shadow(-14px 10px 18px rgba(72, 52, 36, 0.24))',
  },
  kinetic: {
    backdrop:
      'radial-gradient(ellipse 80% 70% at 22% 16%, #242934 0%, #151820 48%, #0B0D12 100%)',
    keyBeam:
      'linear-gradient(232deg, transparent 24%, rgba(226, 238, 255, 0.16) 54%, rgba(190, 242, 100, 0.10) 76%, transparent 96%)',
    rimHalo:
      'radial-gradient(ellipse 46% 50% at 48% 34%, rgba(190, 242, 100, 0.22) 0%, rgba(148, 163, 184, 0.14) 48%, transparent 78%)',
    specularSweep:
      'linear-gradient(248deg, transparent 36%, rgba(220, 252, 164, 0.24) 50%, transparent 64%)',
    floorPlane:
      'linear-gradient(to top, rgba(0, 0, 0, 0.56) 0%, rgba(24, 28, 36, 0.20) 56%, transparent 100%)',
    castShadowOffsetX: 26,
    castShadowColor: 'rgba(0, 0, 0, 0.62)',
    avatarDropShadow: 'drop-shadow(16px 12px 22px rgba(0, 0, 0, 0.55))',
  },
  monolith: {
    backdrop:
      'radial-gradient(ellipse 78% 68% at 20% 20%, #272323 0%, #161519 48%, #0C0C0F 100%)',
    keyBeam:
      'linear-gradient(235deg, transparent 22%, rgba(255, 224, 198, 0.18) 56%, rgba(225, 68, 36, 0.10) 78%, transparent 96%)',
    rimHalo:
      'radial-gradient(ellipse 46% 52% at 46% 35%, rgba(255, 196, 164, 0.20) 0%, rgba(225, 68, 36, 0.14) 50%, transparent 78%)',
    specularSweep:
      'linear-gradient(246deg, transparent 36%, rgba(255, 220, 198, 0.26) 50%, transparent 64%)',
    floorPlane:
      'linear-gradient(to top, rgba(0, 0, 0, 0.58) 0%, rgba(28, 22, 22, 0.22) 55%, transparent 100%)',
    castShadowOffsetX: 28,
    castShadowColor: 'rgba(0, 0, 0, 0.66)',
    avatarDropShadow: 'drop-shadow(18px 12px 24px rgba(0, 0, 0, 0.58))',
  },
  solare: {
    backdrop:
      'radial-gradient(ellipse 86% 74% at 76% 16%, #FFFDF8 0%, #F4EFE5 48%, #E4DDD0 100%)',
    keyBeam:
      'linear-gradient(124deg, transparent 20%, rgba(255, 253, 244, 0.66) 54%, rgba(250, 238, 210, 0.30) 76%, transparent 96%)',
    rimHalo:
      'radial-gradient(ellipse 50% 54% at 54% 33%, rgba(255, 254, 246, 0.84) 0%, rgba(228, 238, 224, 0.26) 54%, transparent 78%)',
    specularSweep:
      'linear-gradient(110deg, transparent 36%, rgba(255, 255, 248, 0.52) 50%, transparent 64%)',
    floorPlane:
      'linear-gradient(to top, rgba(112, 108, 94, 0.20) 0%, rgba(164, 158, 144, 0.06) 54%, transparent 100%)',
    castShadowOffsetX: -22,
    castShadowColor: 'rgba(62, 58, 46, 0.26)',
    avatarDropShadow: 'drop-shadow(-12px 10px 18px rgba(76, 68, 54, 0.20))',
  },
};

export interface LandingPropOption {
  id: LandingPropKind;
  label: string;
  shortLabel: string;
}

export const LANDING_PROPS_BY_TEMPLATE: Record<BuiltInLandingTemplateId, LandingPropOption[]> = {
  lumiere: [
    { id: 'none', label: 'Mãos Livres', shortLabel: 'Mãos Livres' },
    { id: 'diamond-ring-hand', label: 'Anel de Diamante no Dedo', shortLabel: 'Anel no Dedo' },
    { id: 'jewelry-box', label: 'Caixa de Joia 18k', shortLabel: 'Caixa Joia' },
    { id: 'jewelry-necklace', label: 'Colar Ligne d’Or 18k', shortLabel: 'Colar 18k' },
  ],
  verona: [
    { id: 'none', label: 'Mãos Livres', shortLabel: 'Mãos Livres' },
    { id: 'arch-blueprint', label: 'Planta & Projeto', shortLabel: 'Planta' },
    { id: 'house-key', label: 'Chave da Residência', shortLabel: 'Chave Casa' },
    { id: 'material-swatch', label: 'Amostra Travertino', shortLabel: 'Travertino' },
  ],
  kinetic: [
    { id: 'none', label: 'Mãos Livres', shortLabel: 'Mãos Livres' },
    { id: 'ev-keyfob', label: 'Chave Smart GT-01', shortLabel: 'Chave GT-01' },
    { id: 'smartphone', label: 'App Telemetria 800V', shortLabel: 'App GT-01' },
  ],
  monolith: [
    { id: 'none', label: 'Mãos Livres', shortLabel: 'Mãos Livres' },
    { id: 'material-swatch', label: 'Amostras Alumínio & Carvalho', shortLabel: 'Amostras' },
    { id: 'arch-blueprint', label: 'Desenho Industrial', shortLabel: 'Projeto' },
  ],
  solare: [
    { id: 'none', label: 'Mãos Livres', shortLabel: 'Mãos Livres' },
    { id: 'serum-dropper', label: 'Sérum Conta-Gotas', shortLabel: 'Sérum' },
    { id: 'botanical-jar', label: 'Creme Barreira', shortLabel: 'Creme' },
  ],
};

const LANDING_DEFAULT_PROPS: Record<BuiltInLandingTemplateId, LandingPropKind> = {
  lumiere: 'diamond-ring-hand',
  verona: 'arch-blueprint',
  kinetic: 'ev-keyfob',
  monolith: 'material-swatch',
  solare: 'serum-dropper',
};

interface InteractiveSofiaStageProps {
  templateId: LandingTemplateId;
  config: AvatarConfig;
  sentiment: Sentiment;
  walkTrigger: number;
  walkSide: 'left' | 'right';
  walkStartMsRef: React.MutableRefObject<number>;
  isWalking: boolean;
  onWalkComplete: () => void;
  handTrigger: number;
  microTrigger: number;
  cutCue?: { id: number; targetCut: LandingCameraCut } | null;
  speechText: string;
  speechLabel: string;
  strictContext: LandingPageLiveContext;
  isDark: boolean;
  accentHex: string;
  accentInkHex?: string;
  mouseTargetRef: React.MutableRefObject<{ x: number; y: number }>;
  liveBridge?: LandingLiveBridge;
  centerpieceMode?: boolean;
  parallaxOffset?: { x: number; y: number };
  onOpenSofiaConfig?: (tab?: LandingConfigTab) => void;
  landingProp?: LandingPropKind;
  landingPropActionSeq?: number;
  onChangeLandingProp?: (prop: LandingPropKind) => void;
  onManipulateLandingProp?: () => void;
  customPropOptions?: LandingPropOption[];
  autoRingZoomEnabled?: boolean;
}

const InteractiveSofiaStage: React.FC<InteractiveSofiaStageProps> = ({
  templateId,
  config,
  sentiment,
  walkTrigger,
  walkSide,
  walkStartMsRef,
  isWalking,
  onWalkComplete,
  handTrigger,
  microTrigger,
  cutCue,
  speechText,
  speechLabel,
  strictContext,
  isDark,
  accentHex,
  accentInkHex = '#FFFFFF',
  mouseTargetRef,
  liveBridge,
  centerpieceMode = false,
  parallaxOffset,
  onOpenSofiaConfig,
  landingProp = 'none',
  landingPropActionSeq = 0,
  onChangeLandingProp,
  onManipulateLandingProp,
  customPropOptions,
  autoRingZoomEnabled = true,
}) => {
  const [chatDraft, setChatDraft] = useState('');
  const [greetingSmileTrigger, setGreetingSmileTrigger] = useState(0);
  const lastGreetingSmileAtRef = useRef<number>(0);
  const [cameraCut, setCameraCut] = useState<LandingCameraCut>('full');
  const [autoCutEnabled, setAutoCutEnabled] = useState(true);
  const [skinMood, setSkinMood] = useState<LandingSkinMood>('studio');
  const [cutTransitionPulse, setCutTransitionPulse] = useState(false);
  const [autoBreathOffset, setAutoBreathOffset] = useState({ x: 0, y: 0, zoom: 1 });

  const triggerGreetingSmileIfMatched = useCallback((text: string) => {
    if (!isUserGreeting(text)) return;
    const now = Date.now();
    if (now - lastGreetingSmileAtRef.current < 2200) return;
    lastGreetingSmileAtRef.current = now;
    setGreetingSmileTrigger((prev) => prev + 1);
  }, []);

  // Trigger warm greeting smile whenever a live voice visitor greets Sofia on the landing page
  useEffect(() => {
    if (liveBridge?.partialTranscript?.speaker === 'user') {
      triggerGreetingSmileIfMatched(liveBridge.partialTranscript.text);
    }
  }, [liveBridge?.partialTranscript, triggerGreetingSmileIfMatched]);

  useEffect(() => {
    const history = liveBridge?.transcript;
    if (!history || history.length === 0) return;
    const latest = history[history.length - 1];
    if (latest.speaker === 'user') {
      triggerGreetingSmileIfMatched(latest.text);
    }
  }, [liveBridge?.transcript, triggerGreetingSmileIfMatched]);

  const liveStatus = liveBridge?.status ?? AgentStatus.IDLE;
  const isLiveActive =
    liveStatus === AgentStatus.CONNECTING ||
    liveStatus === AgentStatus.LISTENING ||
    liveStatus === AgentStatus.THINKING ||
    liveStatus === AgentStatus.SPEAKING;

  const prevWalkingRef = useRef(isWalking);
  const prevEffectiveCutRef = useRef<LandingCameraCut>('full');
  const autoCutStepRef = useRef(0);
  const cutTimerRef = useRef<number | null>(null);

  const triggerCutImpact = useCallback(() => {
    setCutTransitionPulse(true);
    if (cutTimerRef.current !== null) {
      window.clearTimeout(cutTimerRef.current);
    }
    cutTimerRef.current = window.setTimeout(() => {
      setCutTransitionPulse(false);
      cutTimerRef.current = null;
    }, 260);
  }, []);

  useEffect(
    () => () => {
      if (cutTimerRef.current !== null) {
        window.clearTimeout(cutTimerRef.current);
      }
    },
    []
  );

  // Reset framing cleanly to full body whenever a new walk-in starts; cut smoothly to bust after walk completes
  useEffect(() => {
    if (isWalking) {
      setCameraCut('full');
      prevWalkingRef.current = true;
      return;
    }
    if (prevWalkingRef.current && !isWalking && autoCutEnabled) {
      prevWalkingRef.current = false;
      const timer = window.setTimeout(() => {
        setCameraCut(centerpieceMode ? 'medium' : 'bust');
      }, 900);
      return () => window.clearTimeout(timer);
    }
    prevWalkingRef.current = isWalking;
  }, [isWalking, autoCutEnabled, centerpieceMode]);

  // Honor editorial director cut cues (always allow explicit ring-zoom for immediate jewelry inspection!)
  useEffect(() => {
    if (!cutCue || isWalking) return;
    if (!autoCutEnabled && cutCue.targetCut !== 'ring-zoom') return;
    setCameraCut(cutCue.targetCut);
  }, [cutCue, isWalking, autoCutEnabled]);

  useEffect(() => {
    if (!isWalking && cameraCut === 'ring-zoom' && landingProp !== 'diamond-ring-hand') {
      setCameraCut('bust');
    }
  }, [cameraCut, landingProp, isWalking]);

  // Continuous automatic cinema camera choreography (active both while browsing AND during live speech!)
  useEffect(() => {
    if (!autoCutEnabled || isWalking) return;
    const isSpeaking = liveStatus === AgentStatus.SPEAKING;
    const isRingFeatured = templateId === 'lumiere' && landingProp === 'diamond-ring-hand';
    const sequence: LandingCameraCut[] = isRingFeatured
      ? ['medium', 'ring-zoom', 'bust', 'ring-zoom', 'close']
      : isSpeaking
        ? ['bust', 'close', 'medium', 'bust']
        : centerpieceMode
          ? ['medium', 'bust', 'close', 'full', 'bust']
          : ['bust', 'medium', 'close', 'full'];
    const intervalMs = isRingFeatured ? 5600 : isSpeaking ? 5200 : centerpieceMode ? 6200 : 7400;
    const timer = window.setInterval(() => {
      autoCutStepRef.current = (autoCutStepRef.current + 1) % sequence.length;
      setCameraCut(sequence[autoCutStepRef.current]);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoCutEnabled, isWalking, liveStatus, centerpieceMode, templateId, landingProp]);

  // Subtle organic automated handheld-gimbal camera drift (gentle micro-pan & slow Ken Burns breath)
  useEffect(() => {
    if (!autoCutEnabled || isWalking) {
      setAutoBreathOffset({ x: 0, y: 0, zoom: 1 });
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      setAutoBreathOffset({
        x: Math.sin(t * 0.42) * (centerpieceMode ? 5.5 : 3.2),
        y: Math.cos(t * 0.31) * (centerpieceMode ? 3.4 : 2.0),
        zoom: 1 + Math.sin(t * 0.28) * (centerpieceMode ? 0.018 : 0.011),
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoCutEnabled, isWalking, centerpieceMode]);

  const effectiveCut: LandingCameraCut = isWalking ? 'full' : cameraCut;

  useEffect(() => {
    if (prevEffectiveCutRef.current !== effectiveCut) {
      prevEffectiveCutRef.current = effectiveCut;
      if (!isWalking) {
        triggerCutImpact();
      }
    }
  }, [effectiveCut, isWalking, triggerCutImpact]);

  const activeCutSpec = useMemo(
    () => LANDING_CAMERA_CUTS.find((c) => c.id === effectiveCut) ?? LANDING_CAMERA_CUTS[0],
    [effectiveCut]
  );

  const builtInLightingId: BuiltInLandingTemplateId =
    templateId === 'custom' ? (isDark ? 'lumiere' : 'verona') : templateId;
  const templateProps =
    customPropOptions && customPropOptions.length > 0
      ? customPropOptions
      : LANDING_PROPS_BY_TEMPLATE[builtInLightingId] ?? LANDING_PROPS_BY_TEMPLATE.lumiere;
  const visibleCameraCuts = useMemo(
    () =>
      LANDING_CAMERA_CUTS.filter(
        (c) => c.id !== 'ring-zoom' || templateId === 'lumiere' || landingProp === 'diamond-ring-hand'
      ),
    [templateId, landingProp]
  );

  const lightingSpec = LANDING_STAGE_LIGHTING[builtInLightingId] ?? LANDING_STAGE_LIGHTING.verona;

  const latestLiveModelText = useMemo(() => {
    if (!liveBridge) return '';
    if (liveBridge.partialTranscript?.speaker === 'model' && liveBridge.partialTranscript.text.trim()) {
      return liveBridge.partialTranscript.text.trim();
    }
    for (let i = liveBridge.transcript.length - 1; i >= 0; i -= 1) {
      if (liveBridge.transcript[i].speaker === 'model' && liveBridge.transcript[i].text.trim()) {
        return liveBridge.transcript[i].text.trim();
      }
    }
    return '';
  }, [liveBridge]);

  const displayedCaption =
    isLiveActive && latestLiveModelText ? latestLiveModelText : speechText;

  const statusText = (() => {
    switch (liveStatus) {
      case AgentStatus.CONNECTING:
        return 'Conectando voz...';
      case AgentStatus.LISTENING:
        return 'Ouvindo você...';
      case AgentStatus.THINKING:
        return 'Sofia pensando...';
      case AgentStatus.SPEAKING:
        return 'Sofia falando ao vivo';
      case AgentStatus.ERROR:
        return 'Microfone / conexão';
      default:
        return 'Clique para falar por voz';
    }
  })();

  const stageConfig = useMemo<AvatarConfig>(() => {
    const moodPatch: Partial<AvatarConfig> =
      skinMood === 'dewy'
        ? {
            skinTexture: 'dewy',
            skinTextureIntensity: 0.90,
            faceShadingIntensity: 0.85,
            bodyShadowIntensity: 0.78,
            lightIntensity: 1.12,
          }
        : skinMood === 'dramatic'
          ? {
              skinTexture: 'textured',
              skinTextureIntensity: 0.78,
              faceShadingIntensity: 0.96,
              bodyShadowIntensity: 0.92,
              lightIntensity: 1.14,
              neckShadowOpacity: 0.52,
            }
          : {
              skinTexture: config.skinTexture && config.skinTexture !== 'smooth' ? config.skinTexture : 'dewy',
              skinTextureIntensity: Math.max(0.68, config.skinTextureIntensity ?? 0.76),
              faceShadingIntensity: Math.max(0.82, config.faceShadingIntensity ?? 0.86),
              bodyShadowIntensity: Math.max(0.74, config.bodyShadowIntensity ?? 0.80),
              lightIntensity: Math.max(1.0, config.lightIntensity ?? 1.05),
            };

    return {
      ...config,
      ...moodPatch,
      sceneMode: 'standing',
      modality: config.modality === 'sports-trainer' ? 'general' : config.modality,
      handGesturesEnabled: true,
      handGesturesIntensity: Math.max(0.75, config.handGesturesIntensity ?? 0.78),
      microExpressionsEnabled: true,
      microExpressionsIntensity: Math.max(0.72, config.microExpressionsIntensity ?? 0.72),
    };
  }, [config, skinMood]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = chatDraft.trim();
    if (!q || !liveBridge) return;
    triggerGreetingSmileIfMatched(q);
    setChatDraft('');
    if (autoCutEnabled && !isWalking) {
      setCameraCut('close');
    }
    liveBridge.onSyncLandingContext?.(strictContext);
    const promptWithContext = `[Landing Page ${strictContext.brand} — ${strictContext.segment}] O visitante perguntou: "${q}". Responda em português de forma natural e concisa, estritamente dentro do assunto da landing page ${strictContext.brand}. Se a pergunta sair desse tema, recuse educadamente em 1 frase e reconduza para ${strictContext.brand}.`;
    liveBridge.onSendLiveMessage(promptWithContext);
  };

  const handleManualCut = (nextCut: LandingCameraCut) => {
    setAutoCutEnabled(false);
    if (!isWalking) {
      setCameraCut(nextCut);
    }
  };

  const stageFilter =
    skinMood === 'dramatic'
      ? `${lightingSpec.avatarDropShadow} contrast(1.07) saturate(1.04) brightness(1.01)`
      : skinMood === 'dewy'
        ? `${lightingSpec.avatarDropShadow} contrast(1.03) saturate(1.06) brightness(1.04)`
        : `${lightingSpec.avatarDropShadow} contrast(1.04) saturate(1.04) brightness(1.02)`;

  const showFloorShadow = effectiveCut === 'full' || effectiveCut === 'medium';

  return (
    <div className="relative w-full flex flex-col">
      <div
        className={`relative w-full flex items-end justify-center overflow-hidden ${
          centerpieceMode
            ? 'h-[500px] sm:h-[560px] lg:h-[620px]'
            : 'h-[460px] sm:h-[520px] lg:h-[560px]'
        }`}
        style={{ background: centerpieceMode ? 'transparent' : lightingSpec.backdrop }}
      >
        {/* Architectural studio floor horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] transition-opacity duration-300"
          style={{
            background: lightingSpec.floorPlane,
            opacity: showFloorShadow ? 1 : 0.35,
          }}
        />

        {/* Volumetric directional studio key light shaft */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: lightingSpec.keyBeam,
            opacity: skinMood === 'dramatic' ? 1 : skinMood === 'dewy' ? 0.92 : 0.78,
            transform: parallaxOffset
              ? `translate3d(${(parallaxOffset.x * 12).toFixed(1)}px, ${(parallaxOffset.y * 8).toFixed(1)}px, 0)`
              : undefined,
          }}
        />

        {/* Luminous editorial rim-light halo separating Sofia's hair, shoulders & skin contour */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: lightingSpec.rimHalo,
            opacity: Math.min(1, activeCutSpec.rimBoost * (skinMood === 'dewy' ? 1.15 : 0.95)),
            transform: parallaxOffset
              ? `translate3d(${(parallaxOffset.x * -10).toFixed(1)}px, ${(parallaxOffset.y * -6).toFixed(1)}px, 0)`
              : undefined,
          }}
        />

        {/* Grounded studio contact shadow + directional cast shadow under Sofia's feet */}
        {showFloorShadow && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center justify-center"
          >
            <div
              className="w-[172px] h-[22px] rounded-full blur-md transition-transform duration-300"
              style={{
                background: lightingSpec.castShadowColor,
                transform: `translateX(${lightingSpec.castShadowOffsetX}px) scaleX(${effectiveCut === 'medium' ? 1.18 : 1})`,
              }}
            />
            <div
              className="absolute w-[112px] h-[11px] rounded-full blur-[3px]"
              style={{
                background: isDark ? 'rgba(0, 0, 0, 0.74)' : 'rgba(42, 30, 20, 0.36)',
              }}
            />
          </div>
        )}

        {/* Cinematic camera framing stage wrapper (GPU compositor-only transform & opacity + silky optical ring zoom) */}
        <div
          className={`relative h-full max-h-full flex items-end justify-center will-change-transform transition-transform ${
            effectiveCut === 'ring-zoom'
              ? 'duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]'
              : 'duration-700 ease-out'
          }`}
          style={{
            transform: `translate3d(${(
              (activeCutSpec.translateX ?? 0) +
              autoBreathOffset.x * (effectiveCut === 'ring-zoom' ? 0.45 : 1) +
              (parallaxOffset ? parallaxOffset.x * (effectiveCut === 'ring-zoom' ? 3.5 : 8) : 0)
            ).toFixed(2)}px, ${(
              activeCutSpec.translateY +
              autoBreathOffset.y * (effectiveCut === 'ring-zoom' ? 0.45 : 1) +
              (parallaxOffset ? parallaxOffset.y * (effectiveCut === 'ring-zoom' ? 2 : 4) : 0)
            ).toFixed(2)}px, 0) scale(${(
              (cutTransitionPulse && effectiveCut !== 'ring-zoom'
                ? activeCutSpec.scale * 1.022
                : activeCutSpec.scale) *
              (effectiveCut === 'ring-zoom' ? 1 + (autoBreathOffset.zoom - 1) * 0.5 : autoBreathOffset.zoom)
            ).toFixed(4)})`,
            filter: stageFilter,
          }}
        >
          <Face
            status={liveStatus}
            sentiment={isLiveActive && liveBridge ? liveBridge.sentiment : sentiment}
            analyserRef={liveBridge?.analyserRef}
            outputAudioContextRef={liveBridge?.outputAudioContextRef}
            config={stageConfig}
            mouseTargetRef={mouseTargetRef}
            isCameraOn={false}
            size={640}
            cameraHeight={activeCutSpec.cameraHeight}
            handGestureTrigger={handTrigger}
            microExpressionTrigger={microTrigger}
            greetingSmileTrigger={greetingSmileTrigger}
            autoWalkInOnMount
            walkInTrigger={walkTrigger}
            walkInFromSide={walkSide}
            walkInStartMsRef={walkStartMsRef}
            walkInUseSideProfile={isWalking}
            onWalkInComplete={onWalkComplete}
            latestContextText={displayedCaption}
            landingProp={landingProp}
            landingPropActionSeq={landingPropActionSeq}
            landingPropLabel={
              templateProps.find((p) => p.id === landingProp)?.shortLabel ?? ''
            }
            className="h-full max-h-full w-auto pointer-events-auto"
          />
          {isWalking && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-center z-20">
              <SportsSideView
                key={`lp-walk-${walkTrigger}-${walkSide}`}
                config={stageConfig}
                walkInMode
                walkInFromSide={walkSide}
                walkInStartMsRef={walkStartMsRef}
                className="h-full max-h-full w-auto"
              />
            </div>
          )}
        </div>

        {/* Subtle editorial studio vignette deepening focus on Close & Busto cuts */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 74% 72% at 50% 42%, transparent 48%, rgba(0, 0, 0, 0.54) 100%)'
              : 'radial-gradient(ellipse 76% 74% at 50% 42%, transparent 56%, rgba(44, 34, 24, 0.22) 100%)',
            opacity: activeCutSpec.vignetteOpacity + (skinMood === 'dramatic' ? 0.24 : 0),
          }}
        />

        {/* Crisp optical specular light sweep on camera cut transition */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{
            background: lightingSpec.specularSweep,
            opacity: cutTransitionPulse ? 0.65 : 0,
          }}
        />

        {/* Clean architectural live speech overlay */}
        <div
          className={`absolute left-4 right-4 bottom-3 z-30 p-3.5 border transition-all duration-200 ${
            isDark
              ? 'bg-zinc-950/92 border-zinc-800 text-zinc-100'
              : 'bg-white/94 border-stone-200 text-stone-900'
          }`}
          style={{ backdropFilter: 'blur(10px)' }}
        >
          <div className="flex items-center justify-between gap-3 mb-1">
            <span className="text-xs font-medium truncate" style={{ color: accentHex }}>
              {speechLabel}
            </span>
            <span className={`text-xs shrink-0 ${isDark ? 'text-zinc-400' : 'text-stone-500'}`}>
              {statusText}
            </span>
          </div>
          <p className={`text-sm leading-relaxed line-clamp-3 ${isDark ? 'text-zinc-200' : 'text-stone-700'}`}>
            “{displayedCaption}”
          </p>
          {liveBridge?.errorMessage && (
            <p className="text-xs text-red-500 mt-1.5 font-medium">{liveBridge.errorMessage}</p>
          )}
        </div>
      </div>

      {/* Director Camera Cuts & Studio Skin/Lighting Bar */}
      <div
        className={`px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 ${
          isDark
            ? 'bg-[#101216] border-zinc-800 text-zinc-200'
            : 'bg-[#F8F6F1] border-stone-200 text-stone-800'
        }`}
      >
        <div className="flex items-center gap-1 overflow-x-auto">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium pr-1.5 whitespace-nowrap shrink-0 ${
              isDark ? 'text-zinc-400' : 'text-stone-500'
            }`}
          >
            <ClapperCut className="w-3.5 h-3.5" />
            Cortes
          </span>
          {visibleCameraCuts.map((cut) => {
            const active = effectiveCut === cut.id;
            return (
              <button
                key={cut.id}
                type="button"
                disabled={isWalking}
                onClick={() => handleManualCut(cut.id)}
                className={`px-2 py-1 text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  active
                    ? isDark
                      ? 'border-transparent'
                      : 'border-transparent'
                    : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-500'
                      : 'bg-white border-stone-300/80 text-stone-700 hover:border-stone-600'
                }`}
                style={
                  active
                    ? { backgroundColor: accentHex, color: accentInkHex }
                    : undefined
                }
              >
                {cut.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setAutoCutEnabled((prev) => !prev)}
            className={`px-2 py-1 text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoCutEnabled
                ? isDark
                  ? 'bg-zinc-800 border-zinc-500 text-white'
                  : 'bg-stone-900 border-stone-900 text-white'
                : isDark
                  ? 'bg-transparent border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  : 'bg-transparent border-stone-300 text-stone-500 hover:text-stone-900'
            }`}
            title="Câmera automática alterna enquadramentos e movimento cinematográfico continuamente"
          >
            {autoCutEnabled ? 'Câmera Auto' : 'Manual'}
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium pr-1 whitespace-nowrap shrink-0 ${
              isDark ? 'text-zinc-400' : 'text-stone-500'
            }`}
          >
            <SunGlow className="w-3.5 h-3.5" />
            Pele
          </span>
          {(
            [
              { id: 'studio', label: 'Natural' },
              { id: 'dewy', label: 'Brilho' },
              { id: 'dramatic', label: 'Contraste' },
            ] as const
          ).map((mode) => {
            const active = skinMood === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setSkinMood(mode.id)}
                className={`px-2 py-1 text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? isDark
                      ? 'bg-zinc-100 border-zinc-100 text-zinc-950'
                      : 'bg-stone-900 border-stone-900 text-white'
                    : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-500'
                      : 'bg-white border-stone-300/80 text-stone-700 hover:border-stone-600'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
          {onOpenSofiaConfig && (
            <>
              <button
                type="button"
                onClick={() => onOpenSofiaConfig('clothing')}
                className={`ml-1 px-2 py-1 text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark
                    ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-zinc-400'
                    : 'bg-white border-stone-300 text-stone-800 hover:border-stone-600'
                }`}
                title="Escolher tipo e cor da roupa da Sofia"
              >
                Roupa
              </button>
              <button
                type="button"
                onClick={() => onOpenSofiaConfig('nose-mouth')}
                className={`px-2.5 py-1 text-[11px] font-semibold border inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark
                    ? 'bg-zinc-900 border-zinc-600 text-zinc-100 hover:bg-zinc-800'
                    : 'bg-white border-stone-400 text-stone-900 hover:bg-stone-100'
                }`}
                title="Configurar rosto, nariz, boca, orelhas, roupa e objetos da Sofia"
              >
                <SlidersIcon className="w-3 h-3" />
                Configurar Sofia
              </button>
            </>
          )}
        </div>
      </div>

      {/* Landing-Page-Specific Interactive Object Bar (each page has its own curated objects) */}
      {onChangeLandingProp && (
        <div
          className={`px-4 py-2 border-t flex flex-wrap items-center justify-between gap-2 ${
            isDark
              ? 'bg-[#0C0E12] border-zinc-800/90 text-zinc-200'
              : 'bg-[#F3EFE7] border-stone-200 text-stone-800'
          }`}
        >
          <div className="flex items-center gap-1 overflow-x-auto">
            <span
              className={`text-[11px] font-medium pr-1.5 whitespace-nowrap shrink-0 ${
                isDark ? 'text-zinc-400' : 'text-stone-500'
              }`}
            >
              {templateId === 'lumiere' ? 'Joia na mão' : 'Objeto da página'}
            </span>
            {templateProps.map((item) => {
              const active = landingProp === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChangeLandingProp(item.id);
                    if (item.id === 'diamond-ring-hand' && autoRingZoomEnabled && !isWalking) {
                      setCameraCut('ring-zoom');
                    } else if (effectiveCut === 'ring-zoom' && !isWalking) {
                      setCameraCut('bust');
                    }
                  }}
                  className={`px-2 py-1 text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-transparent'
                      : isDark
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-500'
                        : 'bg-white border-stone-300/80 text-stone-700 hover:border-stone-600'
                  }`}
                  style={
                    active ? { backgroundColor: accentHex, color: accentInkHex } : undefined
                  }
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>
          {landingProp !== 'none' && onManipulateLandingProp && (
            <div className="flex items-center gap-1.5 shrink-0">
              {landingProp === 'diamond-ring-hand' && (
                <button
                  type="button"
                  disabled={isWalking}
                  onClick={() => {
                    if (effectiveCut === 'ring-zoom') {
                      setCameraCut('bust');
                    } else {
                      setAutoCutEnabled(false);
                      setCameraCut('ring-zoom');
                      onManipulateLandingProp();
                    }
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold border border-transparent transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45"
                  style={{ backgroundColor: accentHex, color: accentInkHex }}
                >
                  {effectiveCut === 'ring-zoom' ? 'Voltar ao Busto' : 'Zoom no Anel'}
                </button>
              )}
              <button
                type="button"
                onClick={onManipulateLandingProp}
                className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark
                    ? 'bg-zinc-900 border-zinc-600 text-white hover:border-white'
                    : 'bg-stone-900 border-stone-900 text-white hover:bg-stone-700'
                }`}
              >
                {landingProp === 'diamond-ring-hand' ? 'Girar Mão & Brilho' : 'Mostrar / Girar Objeto'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Live Voice + Text Conversation Bar directly embedded in the Landing Page */}
      {liveBridge && (
        <div
          className={`px-4 py-3 border-t flex flex-col gap-2.5 ${
            isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-stone-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                liveBridge.onSyncLandingContext?.(strictContext);
                liveBridge.onToggleLive();
              }}
              className="px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={
                isLiveActive
                  ? { backgroundColor: '#DC2626', color: '#FFFFFF' }
                  : { backgroundColor: accentHex, color: accentInkHex }
              }
            >
              {isLiveActive ? (
                <>
                  <MicOff className="w-3.5 h-3.5" />
                  Encerrar Voz
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  Falar com a Sofia
                </>
              )}
            </button>

            <form onSubmit={handleChatSubmit} className="flex-1 flex items-center gap-1.5 min-w-0">
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="Digite ou fale com a Sofia..."
                aria-label="Perguntar para a Sofia"
                className={`flex-1 min-w-0 px-3 py-2 text-xs border focus:outline-none ${
                  isDark
                    ? 'bg-zinc-900 border-zinc-700 text-zinc-100 placeholder-zinc-500 focus:border-zinc-400'
                    : 'bg-stone-50 border-stone-300 text-stone-900 placeholder-stone-400 focus:border-stone-600'
                }`}
              />
              <button
                type="submit"
                disabled={!chatDraft.trim()}
                aria-label="Enviar mensagem para a Sofia"
                className={`px-3 py-2 text-xs font-medium border transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isDark
                    ? 'bg-zinc-900 border-zinc-700 text-zinc-100 hover:bg-zinc-800'
                    : 'bg-stone-100 border-stone-300 text-stone-900 hover:bg-stone-200'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface ThematicDebateSectionProps {
  templateId: LandingTemplateId;
  activeTopicIdx: number;
  onSelectTopic: (idx: number) => void;
  onStartDebate: (topic: LandingDebateTopic, mode: 'open' | 'counter' | 'practical') => void;
  isDark: boolean;
  accentHex: string;
  accentInkHex: string;
  headingClassName: string;
  sectionBgClass: string;
  cardBgClass: string;
  borderClass: string;
  mutedTextClass: string;
}

const ThematicDebateSection: React.FC<ThematicDebateSectionProps> = ({
  templateId,
  activeTopicIdx,
  onSelectTopic,
  onStartDebate,
  isDark,
  accentHex,
  accentInkHex,
  headingClassName,
  sectionBgClass,
  cardBgClass,
  borderClass,
  mutedTextClass,
}) => {
  const bundle = LANDING_DEBATES[templateId];
  const activeTopic = bundle.topics[activeTopicIdx] ?? bundle.topics[0];

  return (
    <section className={`border-y ${borderClass} ${sectionBgClass}`}>
      <div className="max-w-[1360px] mx-auto px-6 lg:px-12 py-14 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium" style={{ color: accentHex }}>
              Debate Interativo ao Vivo com a Sofia
            </p>
            <h2
              className={`${headingClassName} text-3xl sm:text-4xl font-semibold leading-tight`}
              style={{ textWrap: 'balance' }}
            >
              {bundle.heading}
            </h2>
          </div>
          <p className={`text-sm max-w-md ${mutedTextClass}`}>{bundle.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Topic Selector List */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {bundle.topics.map((topic, idx) => {
              const selected = idx === activeTopicIdx;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    onSelectTopic(idx);
                    onStartDebate(topic, 'open');
                  }}
                  className={`text-left p-4 border transition-colors cursor-pointer ${
                    selected
                      ? isDark
                        ? 'bg-zinc-900 border-zinc-400 text-white'
                        : 'bg-white border-stone-900 text-stone-950'
                      : `${cardBgClass} ${borderClass} hover:opacity-95`
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="font-tabular-mono text-xs pt-0.5 shrink-0"
                      style={{ color: selected ? accentHex : undefined }}
                    >
                      {topic.index}
                    </span>
                    <span className="text-sm font-medium leading-snug">{topic.question}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Debate Stage Card */}
          <div className={`lg:col-span-7 p-6 sm:p-8 border ${borderClass} ${cardBgClass} flex flex-col justify-between gap-6`}>
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-tabular-mono text-xs" style={{ color: accentHex }}>
                  Tema {activeTopic.index}
                </span>
                <span className={`text-xs ${mutedTextClass}`}>
                  Clique em uma ação para a Sofia debater em voz alta
                </span>
              </div>
              <h3 className={`${headingClassName} text-2xl sm:text-3xl font-semibold leading-snug`}>
                {activeTopic.question}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className={`p-4 border ${borderClass}`}>
                  <div className="text-xs font-medium mb-1.5" style={{ color: accentHex }}>
                    Posição da Sofia
                  </div>
                  <p className={`text-sm leading-relaxed ${isDark ? 'text-zinc-200' : 'text-stone-700'}`}>
                    “{activeTopic.sofiaThesis}”
                  </p>
                </div>
                <div className={`p-4 border ${borderClass}`}>
                  <div className={`text-xs font-medium mb-1.5 ${mutedTextClass}`}>
                    Contraponto comum
                  </div>
                  <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
                    “{activeTopic.counterThesis}”
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-current/10">
              <button
                type="button"
                onClick={() => onStartDebate(activeTopic, 'open')}
                className="px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
                style={{ backgroundColor: accentHex, color: accentInkHex }}
              >
                <Mic className="w-3.5 h-3.5" />
                Ouvir tese da Sofia
              </button>
              <button
                type="button"
                onClick={() => onStartDebate(activeTopic, 'counter')}
                className={`px-4 py-2.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  isDark
                    ? 'border-zinc-700 text-zinc-100 hover:border-zinc-400'
                    : 'border-stone-300 text-stone-900 hover:border-stone-700'
                }`}
              >
                Discordar e provocar réplica
              </button>
              <button
                type="button"
                onClick={() => onStartDebate(activeTopic, 'practical')}
                className={`px-4 py-2.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  isDark
                    ? 'border-zinc-700 text-zinc-200 hover:border-zinc-400'
                    : 'border-stone-300 text-stone-700 hover:border-stone-700'
                }`}
              >
                Pedir exemplo prático
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const SofiaLandingShowcase: React.FC<SofiaLandingShowcaseProps> = ({
  isOpen,
  initialTemplateId,
  initialProp = null,
  initialProductIdx = 0,
  baseConfig,
  customLandingConfig,
  liveBridge,
  onClose,
  onApplyStyleToSofia,
  onUpdateSofiaConfig,
  onRequestCreateLanding,
}) => {
  const effectiveCustomConfig = customLandingConfig ?? DEFAULT_CUSTOM_LANDING_CONFIG;
  const customThemeSpec =
    CUSTOM_LANDING_THEMES[effectiveCustomConfig.themeId] ?? CUSTOM_LANDING_THEMES['luxury-dark'];
  const [activeId, setActiveId] = useState<LandingTemplateId>(initialTemplateId);
  const [useTemplateLook, setUseTemplateLook] = useState(true);
  const [sentiment, setSentiment] = useState<Sentiment>(Sentiment.HAPPY);
  const [handTrigger, setHandTrigger] = useState(0);
  const [microTrigger, setMicroTrigger] = useState(0);
  const [walkTrigger, setWalkTrigger] = useState(1);
  const [walkSide, setWalkSide] = useState<'left' | 'right'>('left');
  const [isWalking, setIsWalking] = useState(true);
  const [appliedToast, setAppliedToast] = useState('');
  const [isSofiaConfigOpen, setIsSofiaConfigOpen] = useState(false);
  const [configTab, setConfigTab] = useState<LandingConfigTab>('face');
  const resolveDefaultPropForId = useCallback(
    (id: LandingTemplateId): LandingPropKind =>
      id === 'custom'
        ? effectiveCustomConfig.defaultProp
        : LANDING_DEFAULT_PROPS[id] ?? 'none',
    [effectiveCustomConfig.defaultProp]
  );
  const [landingProp, setLandingProp] = useState<LandingPropKind>(
    initialTemplateId === 'custom'
      ? effectiveCustomConfig.defaultProp
      : LANDING_DEFAULT_PROPS[initialTemplateId] ?? 'none'
  );
  const [landingPropActionSeq, setLandingPropActionSeq] = useState(0);

  // Template-specific interactive state
  const [lumierePieceIdx, setLumierePieceIdx] = useState(0);
  const [veronaPropertyIdx, setVeronaPropertyIdx] = useState(0);
  const [kineticTripKm, setKineticTripKm] = useState(440);
  const [monolithChapterIdx, setMonolithChapterIdx] = useState(0);
  const [solareGoalIdx, setSolareGoalIdx] = useState(0);
  const [customProductIdx, setCustomProductIdx] = useState(0);
  const [debateTopicIdx, setDebateTopicIdx] = useState(0);
  const [activeDebateCaption, setActiveDebateCaption] = useState<{ label: string; text: string } | null>(null);
  const [cutCue, setCutCue] = useState<{ id: number; targetCut: LandingCameraCut } | null>(null);

  // Smooth scroll + pointer parallax state for Sofia-centered showcase
  const [scrollY, setScrollY] = useState(0);
  const [parallaxPointer, setParallaxPointer] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Shared validated lead-capture form state (reset per template)
  const [leadName, setLeadName] = useState('');
  const [leadContact, setLeadContact] = useState('');
  const [leadNote, setLeadNote] = useState('');
  const [leadError, setLeadError] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const walkStartMsRef = useRef<number>(performance.now());
  const mouseTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastScrollChapterRef = useRef<number>(0);

  const handleOpenSofiaConfig = useCallback((tab?: LandingConfigTab) => {
    if (tab) setConfigTab(tab);
    setIsSofiaConfigOpen(true);
  }, []);

  const handleSelectLandingProp = useCallback(
    (nextProp: LandingPropKind) => {
      setLandingProp(nextProp);
      if (nextProp !== 'none') {
        setLandingPropActionSeq((n) => n + 1);
        setMicroTrigger((n) => n + 1);
      }
      if (
        nextProp === 'diamond-ring-hand' &&
        (activeId !== 'custom' || effectiveCustomConfig.autoRingZoom)
      ) {
        setCutCue((prev) => ({ id: (prev?.id ?? 0) + 1, targetCut: 'ring-zoom' }));
      }
    },
    [activeId, effectiveCustomConfig.autoRingZoom]
  );

  const handleManipulateLandingProp = useCallback(() => {
    setLandingPropActionSeq((n) => n + 1);
    setSentiment(Sentiment.HAPPY);
    setMicroTrigger((n) => n + 1);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setActiveId(initialTemplateId);
      const resolvedProp = initialProp ?? resolveDefaultPropForId(initialTemplateId);
      setLandingProp(resolvedProp);
      setCustomProductIdx(initialProductIdx ?? 0);
      if (resolvedProp !== 'none') {
        setLandingPropActionSeq((n) => n + 1);
      }
      if (
        resolvedProp === 'diamond-ring-hand' &&
        (initialTemplateId !== 'custom' || effectiveCustomConfig.autoRingZoom)
      ) {
        setCutCue((prev) => ({ id: (prev?.id ?? 0) + 1, targetCut: 'ring-zoom' }));
      }
      walkStartMsRef.current = performance.now();
      setIsWalking(true);
      setWalkTrigger((n) => n + 1);
      setLeadSubmitted(false);
      setLeadError('');
      setDebateTopicIdx(0);
      setActiveDebateCaption(null);
      setScrollY(0);
      lastScrollChapterRef.current = 0;
    }
  }, [
    isOpen,
    initialTemplateId,
    initialProp,
    initialProductIdx,
    resolveDefaultPropForId,
    effectiveCustomConfig.autoRingZoom,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSofiaConfigOpen) {
          setIsSofiaConfigOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSofiaConfigOpen, onClose]);

  // Smooth compositor-friendly scroll tracking + chapter-aware auto-camera cues on Lumière parallax landing
  useEffect(() => {
    if (!isOpen) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const nextY = el.scrollTop;
        setScrollY(nextY);
        if (activeId === 'lumiere') {
          const chapter = nextY < 260 ? 0 : nextY < 920 ? 1 : 2;
          if (chapter !== lastScrollChapterRef.current) {
            lastScrollChapterRef.current = chapter;
            const targetCut: LandingCameraCut = chapter === 0 ? 'medium' : chapter === 1 ? 'bust' : 'close';
            setCutCue((prev) => ({ id: (prev?.id ?? 0) + 1, targetCut }));
          }
        }
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, activeId]);

  // Smoothly interpolate pointer parallax coordinates at ~60fps when Lumière or Custom centerpiece page is active
  useEffect(() => {
    if (!isOpen || (activeId !== 'lumiere' && activeId !== 'custom')) return;
    let rafId = 0;
    let curX = 0;
    let curY = 0;
    const step = () => {
      const target = mouseTargetRef.current;
      curX += (target.x - curX) * 0.08;
      curY += (target.y - curY) * 0.08;
      setParallaxPointer((prev) =>
        Math.abs(prev.x - curX) > 0.004 || Math.abs(prev.y - curY) > 0.004
          ? { x: curX, y: curY }
          : prev
      );
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, activeId]);

  const handleLiveConfigChange = useCallback(
    (patch: Partial<AvatarConfig>) => {
      setUseTemplateLook(false);
      if (onUpdateSofiaConfig) {
        onUpdateSofiaConfig(patch);
      } else {
        onApplyStyleToSofia(patch, 'Personalizado');
      }
    },
    [onUpdateSofiaConfig, onApplyStyleToSofia]
  );

  const customPropOptions = useMemo<LandingPropOption[]>(() => {
    const idSet = new Set<LandingPropKind>();
    effectiveCustomConfig.enabledProps.forEach((p) => {
      if (p !== 'none') idSet.add(p);
    });
    effectiveCustomConfig.products.forEach((prod) => {
      if (prod.prop !== 'none') idSet.add(prod.prop);
    });
    if (effectiveCustomConfig.defaultProp !== 'none') {
      idSet.add(effectiveCustomConfig.defaultProp);
    }
    const items = ALL_LANDING_PROP_OPTIONS.filter((opt) => idSet.has(opt.id)).map((opt) => ({
      id: opt.id,
      label: opt.label,
      shortLabel: opt.shortLabel,
    }));
    return [{ id: 'none', label: 'Mãos Livres', shortLabel: 'Mãos Livres' }, ...items];
  }, [effectiveCustomConfig]);

  const activeTemplate = useMemo<LandingPageTemplateMeta>(() => {
    if (activeId === 'custom') {
      return {
        id: 'lumiere',
        brand: effectiveCustomConfig.brand,
        segment: effectiveCustomConfig.segment,
        styleTag: customThemeSpec.label,
        headline: effectiveCustomConfig.headline,
        summary: effectiveCustomConfig.subheadline,
        imageUrl: SOFIA_LANDING_TEMPLATES[0].imageUrl,
        imageAlt: effectiveCustomConfig.brand,
        accentHex: customThemeSpec.accentHex,
        surfaceHex: customThemeSpec.surfaceHex,
        inkHex: customThemeSpec.inkHex,
        isDark: customThemeSpec.isDark,
        sofiaStylePatch: {
          clothingStyle: effectiveCustomConfig.clothingStyle,
          shirtColor: effectiveCustomConfig.shirtColor,
          clothingPattern: effectiveCustomConfig.clothingPattern ?? 'solid',
          shirtSecondaryColor: effectiveCustomConfig.shirtSecondaryColor ?? customThemeSpec.accentHex,
        },
      };
    }
    return SOFIA_LANDING_TEMPLATES.find((t) => t.id === activeId) ?? SOFIA_LANDING_TEMPLATES[0];
  }, [activeId, effectiveCustomConfig, customThemeSpec]);

  const activeStrictContext = useMemo<LandingPageLiveContext>(() => {
    if (activeId === 'custom') {
      const productLines = effectiveCustomConfig.products
        .map((p, idx) => `${idx + 1}) ${p.name} (${p.price}): ${p.description} — Fala: ${p.sofiaPitch}`)
        .join('\n');
      return {
        templateId: 'custom',
        brand: effectiveCustomConfig.brand,
        segment: effectiveCustomConfig.segment,
        systemPrompt: [
          `Você é Sofia, apresentadora oficial ao vivo da landing page "${effectiveCustomConfig.brand}" (${effectiveCustomConfig.segment}).`,
          `Fale ESTRITAMENTE sobre a marca "${effectiveCustomConfig.brand}", sua proposta ("${effectiveCustomConfig.headline} — ${effectiveCustomConfig.subheadline}") e os produtos desta página:`,
          productLines,
          `Se o visitante fugir do assunto, redirecione educadamente para os produtos e o agendamento "${effectiveCustomConfig.primaryCtaLabel}". Responda sempre em português do Brasil natural, conciso e consultivo.`,
        ].join('\n'),
        greetingPrompt: effectiveCustomConfig.openingSpeech,
      };
    }
    return LANDING_STRICT_CONTEXTS[activeId];
  }, [activeId, effectiveCustomConfig]);

  const syncLandingContext = liveBridge?.onSyncLandingContext;
  const stopLiveRef = useRef<(() => void) | undefined>(liveBridge?.onStopLive);
  const liveStatusRef = useRef<AgentStatus>(liveBridge?.status ?? AgentStatus.IDLE);
  stopLiveRef.current = liveBridge?.onStopLive;
  liveStatusRef.current = liveBridge?.status ?? AgentStatus.IDLE;
  const prevIsOpenRef = useRef<boolean>(false);

  useEffect(() => {
    const wasOpen = prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;
    if (isOpen !== wasOpen) {
      const st = liveStatusRef.current;
      if (
        st === AgentStatus.CONNECTING ||
        st === AgentStatus.LISTENING ||
        st === AgentStatus.THINKING ||
        st === AgentStatus.SPEAKING
      ) {
        stopLiveRef.current?.();
      }
    }
    if (!syncLandingContext) return;
    if (isOpen) {
      syncLandingContext(activeStrictContext);
    } else {
      syncLandingContext(null);
    }
  }, [isOpen, activeStrictContext, syncLandingContext]);

  useEffect(
    () => () => {
      syncLandingContext?.(null);
    },
    [syncLandingContext]
  );

  const effectiveSofiaConfig = useMemo<AvatarConfig>(() => {
    if (!useTemplateLook) return baseConfig;
    return {
      ...baseConfig,
      ...activeTemplate.sofiaStylePatch,
    };
  }, [baseConfig, activeTemplate, useTemplateLook]);

  const triggerSofiaReaction = useCallback((nextSentiment: Sentiment) => {
    setSentiment(nextSentiment);
    setHandTrigger((n) => n + 1);
    setMicroTrigger((n) => n + 1);
  }, []);

  const handleSelectTemplate = useCallback(
    (nextId: LandingTemplateId) => {
      if (nextId !== 'custom') {
        const nextCtx = LANDING_STRICT_CONTEXTS[nextId];
        liveBridge?.onSyncLandingContext?.(nextCtx);
      }
      // Stop any ongoing voice session from the previous landing page so old subject audio never bleeds over
      if (
        liveBridge &&
        (liveBridge.status === AgentStatus.CONNECTING ||
          liveBridge.status === AgentStatus.LISTENING ||
          liveBridge.status === AgentStatus.THINKING ||
          liveBridge.status === AgentStatus.SPEAKING)
      ) {
        liveBridge.onStopLive();
      }
      setActiveId(nextId);
      setLandingProp(resolveDefaultPropForId(nextId));
      setCustomProductIdx(0);
      setDebateTopicIdx(0);
      setActiveDebateCaption(null);
      setLeadSubmitted(false);
      setLeadError('');
      setSentiment(Sentiment.HAPPY);
      setWalkSide((prev) => (prev === 'left' ? 'right' : 'left'));
      walkStartMsRef.current = performance.now();
      setIsWalking(true);
      setWalkTrigger((n) => n + 1);
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [liveBridge, resolveDefaultPropForId]
  );

  const handleReplayWalkIn = useCallback(() => {
    setWalkSide((prev) => (prev === 'left' ? 'right' : 'left'));
    walkStartMsRef.current = performance.now();
    setIsWalking(true);
    setWalkTrigger((n) => n + 1);
  }, []);

  const handleWalkComplete = useCallback(() => {
    setIsWalking(false);
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>(`#${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = leadName.trim();
    const cleanContact = leadContact.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContact);
    const phoneDigits = cleanContact.replace(/\D/g, '');
    const phoneOk = phoneDigits.length >= 10;

    if (cleanName.length < 2) {
      setLeadError('Informe seu nome completo para continuar.');
      return;
    }
    if (!emailOk && !phoneOk) {
      setLeadError('Informe um e-mail válido ou WhatsApp com DDD.');
      return;
    }
    setLeadError('');
    setLeadSubmitted(true);
    triggerSofiaReaction(Sentiment.HAPPY);
  };

  const handlePointerMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    mouseTargetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  }, []);

  const triggerDirectorCut = useCallback((targetCut: LandingCameraCut) => {
    setCutCue((prev) => ({ id: (prev?.id ?? 0) + 1, targetCut }));
  }, []);

  if (!isOpen) return null;

  // Template 0 data: Maison Lumière (Sofia-Centered Parallax Haute Joaillerie)
  const lumierePieces = [
    {
      name: 'Solitário Éclat 2.4ct',
      subtitle: 'Ouro Champanhe 18k · Lapidação Esmeralda',
      price: 'R$ 94.000',
      specs: '2,40 ct · Cor D · Pureza VVS1 · Certificado GIA',
      cut: 'ring-zoom' as LandingCameraCut,
      prop: 'diamond-ring-hand' as LandingPropKind,
      speech:
        'O Solitário Éclat destaca um diamante lapidação esmeralda de 2,4 quilates em ouro champanhe escovado 18k — veja no meu dedo como as garras invisíveis maximizam a entrada de luz.',
    },
    {
      name: 'Colar Ligne d’Or',
      subtitle: 'Malha Articulada em Ouro 18k · Brilho Linear',
      price: 'R$ 68.500',
      specs: '42 cm · Ouro 18k Reciclado · 38 diamantes baguette',
      cut: 'bust' as LandingCameraCut,
      prop: 'jewelry-necklace' as LandingPropKind,
      speech:
        'O Colar Ligne d’Or acompanha naturalmente a linha das clavículas com elos articulados à mão, refletindo a luz quente a cada movimento do pescoço.',
    },
    {
      name: 'Brinco Goutte de Nuit',
      subtitle: 'Pérola Barroca & Ouro Escovado',
      price: 'R$ 34.200',
      specs: 'Pérola South Sea · Ouro 18k · Fecho ergonômico',
      cut: 'close' as LandingCameraCut,
      prop: 'jewelry-box' as LandingPropKind,
      speech:
        'O Brinco Goutte de Nuit une pérolas naturais selecionadas à mão com acabamento em ouro fosco, desenhado para emoldurar o rosto com leveza o dia inteiro.',
    },
  ];
  const activeLumierePiece = lumierePieces[lumierePieceIdx] ?? lumierePieces[0];
  const heroBgParallaxY = Math.min(110, scrollY * 0.24);
  const heroWingParallaxY = Math.min(48, scrollY * 0.09);
  const macroParallaxY = Math.max(-36, Math.min(36, (scrollY - 640) * 0.08));

  // Template 1 data: Atelier Vérona
  const veronaResidences = [
    {
      name: 'Pavilhão Jardins',
      meta: '680 m² · Travertino Romano · São Paulo',
      price: 'R$ 18,4 milhões',
      speech:
        'O Pavilhão Jardins integra 680 m² em um único pavimento ao redor do espelho d’água. Posso reservar uma visita privada amanhã às 16h.',
    },
    {
      name: 'Casa Alto da Boa Vista',
      meta: '920 m² · Concreto e Carvalho · São Paulo',
      price: 'R$ 24,9 milhões',
      speech:
        'A Casa Alto da Boa Vista oferece galeria de arte climatizada e jardim assinado. Quer receber a planta baixa comentada no seu WhatsApp?',
    },
    {
      name: 'Cobertura Arpoador',
      meta: '510 m² · Vista 270° Oceano · Rio de Janeiro',
      price: 'R$ 21,2 milhões',
      speech:
        'A Cobertura Arpoador tem pé-direito duplo voltado para o pôr do sol no mar. Já deixei os documentos de incorporação prontos para você.',
    },
  ];

  // Template 2 data: Kinetic Lab GT-01 Road Trip & Range Simulator
  const kineticStops = kineticTripKm <= 600 ? 0 : 1;
  const kineticChargeMinutes = kineticStops * 18;
  const kineticEnergyCost = Math.round(kineticTripKm * 0.24);
  const kineticV8Savings = Math.round(kineticTripKm * 1.14);
  const kineticSpeech =
    kineticStops === 0
      ? `Em um trajeto de ${kineticTripKm.toLocaleString('pt-BR')} km, o GT-01 completa a viagem direto sem nenhuma parada de recarga, com sobra de bateria e economia estimada de R$ ${kineticV8Savings.toLocaleString('pt-BR')} frente a um V8.`
      : `Para ${kineticTripKm.toLocaleString('pt-BR')} km na estrada, uma única parada rápida de 18 minutos em carregador 800V devolve mais de 400 km de autonomia com custo de energia de apenas R$ ${kineticEnergyCost.toLocaleString('pt-BR')}.`;

  // Template 3 data: Monolith Studio (Industrial Design & Spatial Architecture)
  const monolithChapters = [
    {
      num: '01.',
      title: 'Alumínio Escovado & Aço Bruto',
      detail:
        'Chapas estruturais dobradas a frio sem soldas aparentes, tratadas para desenvolver pátina natural ao longo de décadas de uso.',
      metric: 'Garantia estrutural vitalícia · Tiragem numerada',
      speech:
        'Cada mesa monolítica nasce de uma única chapa dobrada com precisão milimétrica, sem parafusos visíveis e feita para atravessar gerações.',
    },
    {
      num: '02.',
      title: 'Carvalho Maciço & Pedra Natural',
      detail:
        'Pranchas de carvalho europeu certificado secas em estufa combinadas com blocos maciços de basalto e concreto arquitetônico pigmentado.',
      metric: '100% matéria-prima maciça · Zero laminados sintéticos',
      speech:
        'Usamos apenas madeira maciça e pedra natural porque são materiais que podem ser restaurados décadas depois, em vez de descartados.',
    },
    {
      num: '03.',
      title: 'Arquitetura de Interiores',
      detail:
        'Projetos espaciais para residências, galerias e estúdios criativos onde luz natural rasante, proporção e acústica definem o silêncio do ambiente.',
      metric: '42 espaços assinados entre São Paulo e Lisboa',
      speech:
        'Na arquitetura de interiores, retiramos todo excesso visual para que a luz do fim da tarde sobre o concreto e a madeira seja a protagonista.',
    },
  ];

  // Template 4 data: Solaré Botânica
  const solareGoals = [
    {
      name: 'Hidratação Profunda',
      formula: 'Sérum Ácido Poliglutâmico + Esqualano de Oliva',
      price: 'R$ 340 · Protocolo 60 dias',
      speech:
        'Para pele desidratada, recomendo aplicar três gotas do Sérum Âmbar 01 sobre a pele úmida logo após a limpeza matinal.',
    },
    {
      name: 'Luminosidade Diária',
      formula: 'Vitamina C Estabilizada 15% + Extrato de Camu-Camu',
      price: 'R$ 385 · Protocolo 60 dias',
      speech:
        'Nosso concentrado de Camu-Camu devolve viço em 14 dias sem sensibilizar. Posso montar a rotina completa de manhã e noite para você.',
    },
    {
      name: 'Barreira Urbana',
      formula: 'Niacinamida 8% + Ceramidas Botânicas + Eucalipto Azul',
      price: 'R$ 360 · Protocolo 60 dias',
      speech:
        'Se sua rotina envolve ar-condicionado e poluição, o Elixir Barreira sela a hidratação e acalma a vermelhidão já na primeira semana.',
    },
  ];

  const isLiveConnected = Boolean(
    liveBridge &&
      (liveBridge.status === AgentStatus.LISTENING ||
        liveBridge.status === AgentStatus.THINKING ||
        liveBridge.status === AgentStatus.SPEAKING ||
        liveBridge.status === AgentStatus.CONNECTING)
  );

  const speakTopicIfLive = (topicPrompt: string, startIfIdle = false) => {
    if (!liveBridge) return;
    liveBridge.onSyncLandingContext?.(activeStrictContext);
    if (isLiveConnected || startIfIdle) {
      liveBridge.onSendLiveMessage(topicPrompt);
    }
  };

  const handleDebateAction = (
    topic: LandingDebateTopic,
    mode: 'open' | 'counter' | 'practical'
  ) => {
    const prompt =
      mode === 'counter'
        ? topic.counterPrompt
        : mode === 'practical'
          ? topic.practicalPrompt
          : topic.openPrompt;
    setActiveDebateCaption({
      label: `Debate ${topic.index} ${mode === 'counter' ? 'Réplica ao vivo' : mode === 'practical' ? 'Exemplo prático' : 'Tese da Sofia'}`,
      text: topic.sofiaThesis,
    });
    triggerSofiaReaction(mode === 'counter' ? Sentiment.SURPRISED : Sentiment.HAPPY);
    triggerDirectorCut(mode === 'counter' ? 'close' : mode === 'practical' ? 'medium' : 'bust');
    speakTopicIfLive(prompt, true);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-black overflow-hidden"
      onClick={(e) => e.stopPropagation()}
      onMouseMove={handlePointerMove}
      role="dialog"
      aria-modal="true"
      aria-label={`Prévia da Landing Page ${activeTemplate.brand}`}
    >
      {/* Scrollable full-bleed Landing Page viewport */}
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth"
        style={{
          backgroundColor: activeTemplate.surfaceHex,
          color: activeTemplate.inkHex,
        }}
      >
        {/* ================================================================= */}
        {/* TEMPLATE 0: MAISON LUMIÈRE — Sofia-Centered Parallax Showcase     */}
        {/* ================================================================= */}
        {activeId === 'lumiere' && (
          <div className="min-h-full bg-[#0A090C] text-[#F6F2EA] font-dm-body pb-28 overflow-x-hidden">
            {/* Strict 3-zone Top Bar Contract */}
            <header
              className="sticky top-0 z-40 bg-[#0A090C]/90 border-b border-[#D9B77A]/20"
              style={{ backdropFilter: 'blur(12px)' }}
            >
              <div className="max-w-[1400px] mx-auto px-6 lg:px-12 h-20 flex items-center justify-between gap-8">
                <a
                  href="#lumiere-hero"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('lumiere-hero');
                  }}
                  className="font-luxury-serif text-2xl font-semibold tracking-tight text-[#F6F2EA] whitespace-nowrap shrink-0"
                >
                  Maison Lumière
                </a>
                <nav className="hidden md:flex items-center gap-8 text-sm text-stone-300">
                  <button
                    type="button"
                    onClick={() => scrollToSection('lumiere-hero')}
                    className="hover:text-[#D9B77A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Galeria
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('lumiere-criacoes')}
                    className="hover:text-[#D9B77A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Criações
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('lumiere-debate')}
                    className="hover:text-[#D9B77A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Debate
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('lumiere-agendar')}
                    className="hover:text-[#D9B77A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Agendar
                  </button>
                </nav>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      triggerSofiaReaction(Sentiment.HAPPY);
                      scrollToSection('lumiere-agendar');
                    }}
                    className="px-5 py-2.5 text-sm font-medium bg-[#D9B77A] text-[#0A090C] hover:bg-[#E7CA94] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Visita Privada
                  </button>
                </div>
              </div>
            </header>

            {/* Full-Bleed Multi-Layer Parallax Hero with Sofia at Exact Center */}
            <section id="lumiere-hero" className="relative overflow-hidden border-b border-[#D9B77A]/15">
              {/* Layer 0: Deep Parallax Architectural Backdrop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <img
                  src="/src/assets/images/lumiere_hero_gallery_1798401295398.jpg"
                  alt=""
                  className="w-full h-full object-cover opacity-55 will-change-transform"
                  style={{
                    transform: `translate3d(${(-parallaxPointer.x * 16).toFixed(1)}px, ${(
                      heroBgParallaxY - parallaxPointer.y * 10
                    ).toFixed(1)}px, 0) scale(1.12)`,
                  }}
                />
                {/* Editorial dark depth gradient ensuring crisp legibility */}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(10,9,12,0.78) 0%, rgba(10,9,12,0.52) 45%, rgba(10,9,12,0.92) 100%)',
                  }}
                />
                {/* Layer 1: Volumetric Golden Light Beams shifting on pointer parallax */}
                <div
                  className="absolute -inset-x-20 -top-24 h-[560px] opacity-35 will-change-transform"
                  style={{
                    background:
                      'conic-gradient(from 195deg at 50% 0%, transparent 0deg, rgba(217,183,122,0.34) 22deg, transparent 48deg, rgba(255,244,220,0.2) 66deg, transparent 96deg)',
                    transform: `translate3d(${(parallaxPointer.x * 26).toFixed(1)}px, ${(
                      heroBgParallaxY * 0.45
                    ).toFixed(1)}px, 0)`,
                  }}
                />
                {/* Layer 2: Soft Floating Ambient Champagne Light Orbs (compositor-only) */}
                <div
                  className="absolute left-[14%] top-[24%] w-56 h-56 rounded-full opacity-20 blur-3xl will-change-transform"
                  style={{
                    background: 'radial-gradient(circle, rgba(217,183,122,0.65) 0%, transparent 72%)',
                    transform: `translate3d(${(parallaxPointer.x * 34).toFixed(1)}px, ${(
                      -heroBgParallaxY * 0.35 + parallaxPointer.y * 18
                    ).toFixed(1)}px, 0)`,
                  }}
                />
                <div
                  className="absolute right-[12%] bottom-[18%] w-64 h-64 rounded-full opacity-20 blur-3xl will-change-transform"
                  style={{
                    background: 'radial-gradient(circle, rgba(246,232,202,0.55) 0%, transparent 72%)',
                    transform: `translate3d(${(-parallaxPointer.x * 30).toFixed(1)}px, ${(
                      -heroBgParallaxY * 0.28 - parallaxPointer.y * 16
                    ).toFixed(1)}px, 0)`,
                  }}
                />
              </div>

              <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-10 pt-10 pb-16 space-y-8">
                {/* Centered Display Header */}
                <div
                  className="max-w-3xl mx-auto text-center space-y-3 will-change-transform"
                  style={{
                    transform: `translate3d(${(parallaxPointer.x * -5).toFixed(1)}px, ${(
                      -heroWingParallaxY * 0.22
                    ).toFixed(1)}px, 0)`,
                  }}
                >
                  <p className="text-xs tracking-[0.2em] uppercase text-[#D9B77A]">
                    Alta Joalheria · Jardins, São Paulo · Acervo 2026
                  </p>
                  <h1
                    className="font-luxury-serif font-semibold tracking-tight leading-[1.03] text-[#F6F2EA]"
                    style={{ fontSize: 'clamp(2.4rem, 4.4vw, 4rem)', textWrap: 'balance' }}
                  >
                    Presença viva no centro da luz, do ouro e da lapidação.
                  </h1>
                  <p className="text-sm sm:text-base text-stone-300 max-w-2xl mx-auto leading-relaxed">
                    Sofia conduz cada visita privada no salão Maison Lumière — câmera automática em
                    movimento, resposta ao vivo por voz e curadoria sob medida em ouro 18k.
                  </p>
                </div>

                {/* Symmetrical 12-Column Centerpiece Grid: Left Wing | SOFIA CENTER | Right Wing */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  {/* LEFT PARALLAX WING: Collection Selector */}
                  <div
                    className="lg:col-span-3 flex flex-col justify-between gap-4 bg-[#121016]/85 border border-[#D9B77A]/20 p-5 will-change-transform order-2 lg:order-1"
                    style={{
                      backdropFilter: 'blur(10px)',
                      transform: `translate3d(${(parallaxPointer.x * -8).toFixed(1)}px, ${(
                        heroWingParallaxY * 0.55 - parallaxPointer.y * 5
                      ).toFixed(1)}px, 0)`,
                    }}
                  >
                    <div className="space-y-4">
                      <div className="border-b border-[#D9B77A]/15 pb-3">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-[#D9B77A]">
                          Coleção Privée
                        </p>
                        <p className="text-xs text-stone-400 mt-1">
                          Selecione uma joia para a Sofia apresentar em destaque.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        {lumierePieces.map((piece, idx) => (
                          <button
                            key={piece.name}
                            type="button"
                            onClick={() => {
                              setActiveDebateCaption(null);
                              setLumierePieceIdx(idx);
                              setLandingProp(piece.prop);
                              setLandingPropActionSeq((n) => n + 1);
                              triggerSofiaReaction(idx === 0 ? Sentiment.HAPPY : idx === 1 ? Sentiment.SURPRISED : Sentiment.NEUTRAL);
                              triggerDirectorCut(piece.cut);
                              speakTopicIfLive(
                                `Como curadora-chefe da Maison Lumière, apresente em 2 frases envolventes a joia "${piece.name}" (${piece.subtitle}, ${piece.specs}, ${piece.price}).`,
                                true
                              );
                            }}
                            className={`w-full text-left p-3.5 border transition-colors cursor-pointer ${
                              lumierePieceIdx === idx
                                ? 'bg-[#D9B77A]/15 border-[#D9B77A] text-[#F6F2EA]'
                                : 'bg-[#0C0B0F]/75 border-stone-800 text-stone-300 hover:border-[#D9B77A]/50'
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-sm font-medium">{piece.name}</span>
                              <span className="font-tabular-mono text-xs text-[#D9B77A] whitespace-nowrap">
                                {piece.price}
                              </span>
                            </div>
                            <p className="text-xs text-stone-400 mt-1">{piece.subtitle}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-stone-800/90 flex items-center justify-between text-xs text-stone-400">
                      <span>Atendimento individual</span>
                      <span className="font-tabular-mono text-[#D9B77A]">01 / 03</span>
                    </div>
                  </div>

                  {/* CENTERPIECE STAGE: SOFIA AT THE EXACT CENTER */}
                  <div className="lg:col-span-6 relative flex flex-col justify-between bg-[#110F15]/90 border border-[#D9B77A]/35 shadow-[0_30px_90px_rgba(0,0,0,0.75)] order-1 lg:order-2">
                    <InteractiveSofiaStage
                      templateId="lumiere"
                      config={effectiveSofiaConfig}
                      sentiment={sentiment}
                      walkTrigger={walkTrigger}
                      walkSide={walkSide}
                      walkStartMsRef={walkStartMsRef}
                      isWalking={isWalking}
                      onWalkComplete={handleWalkComplete}
                      handTrigger={handTrigger}
                      microTrigger={microTrigger}
                      cutCue={cutCue}
                      speechLabel={activeDebateCaption?.label ?? activeLumierePiece.name}
                      speechText={activeDebateCaption?.text ?? activeLumierePiece.speech}
                      strictContext={LANDING_STRICT_CONTEXTS.lumiere}
                      isDark
                      accentHex="#D9B77A"
                      accentInkHex="#0A090C"
                      mouseTargetRef={mouseTargetRef}
                      liveBridge={liveBridge}
                      centerpieceMode
                      parallaxOffset={parallaxPointer}
                      onOpenSofiaConfig={handleOpenSofiaConfig}
                      landingProp={landingProp}
                      landingPropActionSeq={landingPropActionSeq}
                      onChangeLandingProp={handleSelectLandingProp}
                      onManipulateLandingProp={handleManipulateLandingProp}
                    />
                  </div>

                  {/* RIGHT PARALLAX WING: Active Piece Dossier + Quick Controls */}
                  <div
                    className="lg:col-span-3 flex flex-col justify-between gap-5 bg-[#121016]/85 border border-[#D9B77A]/20 p-5 will-change-transform order-3"
                    style={{
                      backdropFilter: 'blur(10px)',
                      transform: `translate3d(${(parallaxPointer.x * 8).toFixed(1)}px, ${(
                        -heroWingParallaxY * 0.45 + parallaxPointer.y * 5
                      ).toFixed(1)}px, 0)`,
                    }}
                  >
                    <div className="space-y-4">
                      <div className="border-b border-[#D9B77A]/15 pb-3">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-[#D9B77A]">
                          Peça em Curadoria
                        </p>
                        <h2 className="font-luxury-serif text-2xl font-semibold text-[#F6F2EA] mt-1">
                          {activeLumierePiece.name}
                        </h2>
                      </div>

                      <p className="text-xs text-stone-300 leading-relaxed">
                        {activeLumierePiece.specs}
                      </p>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="p-3 bg-[#0C0B0F]/80 border border-stone-800">
                          <div className="text-[11px] text-stone-400">Valor</div>
                          <div className="font-tabular-mono text-sm font-semibold text-[#F6F2EA] mt-0.5">
                            {activeLumierePiece.price}
                          </div>
                        </div>
                        <div className="p-3 bg-[#0C0B0F]/80 border border-stone-800">
                          <div className="text-[11px] text-stone-400">Origem</div>
                          <div className="font-tabular-mono text-sm font-semibold text-[#D9B77A] mt-0.5">
                            GIA · 18k
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          triggerSofiaReaction(Sentiment.HAPPY);
                          triggerDirectorCut('close');
                          speakTopicIfLive(
                            `Como curadora da Maison Lumière, apresente os detalhes de luz, cravação e exclusividade da peça "${activeLumierePiece.name}" e convide o cliente para uma prova privada.`,
                            true
                          );
                        }}
                        className="w-full px-4 py-3 text-xs font-semibold bg-[#D9B77A] text-[#0A090C] hover:bg-[#E7CA94] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        Ouvir Sofia sobre esta joia
                      </button>

                      <button
                        type="button"
                        onClick={handleReplayWalkIn}
                        className="w-full px-4 py-2.5 text-xs font-medium border border-stone-700 text-stone-200 hover:border-[#D9B77A] hover:text-[#D9B77A] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Ver Sofia entrar em cena
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsSofiaConfigOpen(true)}
                        className="w-full px-4 py-2.5 text-xs font-medium bg-stone-900/90 border border-[#D9B77A]/35 text-[#F6F2EA] hover:border-[#D9B77A] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <SlidersIcon className="w-3.5 h-3.5" />
                        Configurar Sofia ao vivo
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Asymmetric Parallax Editorial Macro & Craft Spread */}
            <section id="lumiere-criacoes" className="max-w-[1400px] mx-auto px-6 lg:px-12 py-20 space-y-12">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#D9B77A]">
                    Ofício & Proporção
                  </p>
                  <h2
                    className="font-luxury-serif text-3xl sm:text-4xl font-semibold text-[#F6F2EA]"
                    style={{ textWrap: 'balance' }}
                  >
                    Ouro escovado à mão e lapidação sob luz natural.
                  </h2>
                </div>
                <p className="text-sm text-stone-400 max-w-md leading-relaxed">
                  Cada peça leva até 140 horas de bancada no nosso ateliê, unindo cravação
                  microscópica e conforto anatômico para acompanhar o movimento do corpo.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <button
                  type="button"
                  onClick={() => {
                    setLumierePieceIdx(0);
                    triggerSofiaReaction(Sentiment.HAPPY);
                    triggerDirectorCut('close');
                    speakTopicIfLive(
                      'Como curadora da Maison Lumière, conte o diferencial da lapidação esmeralda e do ouro champanhe escovado do Solitário Éclat.',
                      true
                    );
                    scrollToSection('lumiere-hero');
                  }}
                  className="lg:col-span-7 group text-left relative overflow-hidden border border-[#D9B77A]/20 aspect-[4/3] will-change-transform cursor-pointer"
                  style={{
                    transform: `translate3d(0, ${(-macroParallaxY * 0.65).toFixed(1)}px, 0)`,
                  }}
                >
                  <ResilientEditorialPhoto
                    src="/src/assets/images/lumiere_ring_macro_1798401298060.jpg"
                    alt="Anel solitário em ouro champanhe escovado 18k com diamante lapidação esmeralda sobre basalto"
                    fallbackBg="linear-gradient(135deg, #211D18 0%, #0E0C10 100%)"
                    fallbackTitle="Solitário Éclat · Ouro 18k"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#D9B77A]">Macro · Lapidação Esmeralda</p>
                      <p className="font-luxury-serif text-2xl font-semibold text-[#F6F2EA]">
                        Solitário Éclat 2.4ct
                      </p>
                    </div>
                    <span className="text-xs text-stone-200 inline-flex items-center gap-1 whitespace-nowrap">
                      Ouvir Sofia
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>

                <div
                  className="lg:col-span-5 space-y-6 will-change-transform"
                  style={{
                    transform: `translate3d(0, ${(macroParallaxY * 0.55).toFixed(1)}px, 0)`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setLumierePieceIdx(1);
                      triggerSofiaReaction(Sentiment.SURPRISED);
                      triggerDirectorCut('bust');
                      speakTopicIfLive(
                        'Como curadora da Maison Lumière, explique como funciona o processo artesanal de bancada, rastreabilidade de gemas e ajuste sob medida.',
                        true
                      );
                      scrollToSection('lumiere-hero');
                    }}
                    className="group block w-full text-left relative overflow-hidden border border-[#D9B77A]/20 aspect-[4/3] cursor-pointer"
                  >
                    <ResilientEditorialPhoto
                      src="/src/assets/images/lumiere_atelier_craft_1798401297518.jpg"
                      alt="Bancada de alta joalheria com ferramentas de precisão em latão e pedras naturais sob luz dramática"
                      fallbackBg="linear-gradient(135deg, #1E1A16 0%, #0D0C10 100%)"
                      fallbackTitle="Ateliê de Cravação · Maison Lumière"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/85 via-black/30 to-transparent">
                      <p className="text-xs text-[#D9B77A]">Bancada Autoral · Jardins</p>
                      <p className="font-luxury-serif text-xl font-semibold text-[#F6F2EA]">
                        Cravação e polimento sob medida
                      </p>
                    </div>
                  </button>

                  <div className="grid grid-cols-3 gap-4 border-t border-[#D9B77A]/20 pt-5">
                    <div>
                      <div className="font-luxury-serif text-2xl font-semibold font-tabular-mono text-[#D9B77A]">
                        18k
                      </div>
                      <p className="text-xs text-stone-400 mt-0.5">Ouro rastreável</p>
                    </div>
                    <div>
                      <div className="font-luxury-serif text-2xl font-semibold font-tabular-mono text-[#D9B77A]">
                        140h
                      </div>
                      <p className="text-xs text-stone-400 mt-0.5">Média de bancada</p>
                    </div>
                    <div>
                      <div className="font-luxury-serif text-2xl font-semibold font-tabular-mono text-[#D9B77A]">
                        GIA
                      </div>
                      <p className="text-xs text-stone-400 mt-0.5">Gemas certificadas</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Thematic Live Debate strictly locked to Maison Lumière */}
            <div id="lumiere-debate">
              <ThematicDebateSection
                templateId="lumiere"
                activeTopicIdx={debateTopicIdx}
                onSelectTopic={setDebateTopicIdx}
                onStartDebate={handleDebateAction}
                isDark
                accentHex="#D9B77A"
                accentInkHex="#0A090C"
                headingClassName="font-luxury-serif text-[#F6F2EA]"
                sectionBgClass="bg-[#110F15]"
                cardBgClass="bg-[#0A090C]"
                borderClass="border-[#D9B77A]/20"
                mutedTextClass="text-stone-400"
              />
            </div>

            {/* Private Salon Appointment Form */}
            <section id="lumiere-agendar" className="max-w-[1400px] mx-auto px-6 lg:px-12 py-16">
              <div className="bg-[#121016] border border-[#D9B77A]/25 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-2">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#D9B77A]">
                    Salão Privado · Al. Gabriel Monteiro
                  </p>
                  <h2 className="font-luxury-serif text-3xl font-semibold text-[#F6F2EA]">
                    Reserve uma apresentação com a Sofia.
                  </h2>
                  <p className="text-sm text-stone-400">
                    Escolha seu horário para provar {activeLumierePiece.name} sob iluminação natural
                    e receber certificado digital de autenticidade.
                  </p>
                </div>
                <div className="lg:col-span-7">
                  {leadSubmitted ? (
                    <div className="p-6 bg-[#0A090C] border border-[#D9B77A]/50 space-y-2">
                      <div className="flex items-center gap-2 text-[#D9B77A] text-sm font-medium">
                        <Check className="w-4 h-4" />
                        Reserva confirmada no Salão Privado
                      </div>
                      <p className="text-sm text-stone-300">
                        Obrigado, {leadName}. Separamos <strong>{activeLumierePiece.name}</strong>{' '}
                        e enviamos os detalhes da sua visita para {leadContact}.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleLeadSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        type="text"
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        placeholder="Seu nome completo"
                        aria-label="Seu nome completo"
                        className="px-4 py-3 text-sm bg-[#0A090C] border border-stone-700 text-[#F6F2EA] focus:outline-none focus:border-[#D9B77A]"
                      />
                      <input
                        type="text"
                        value={leadContact}
                        onChange={(e) => setLeadContact(e.target.value)}
                        placeholder="E-mail ou WhatsApp"
                        aria-label="E-mail ou WhatsApp"
                        className="px-4 py-3 text-sm bg-[#0A090C] border border-stone-700 text-[#F6F2EA] focus:outline-none focus:border-[#D9B77A]"
                      />
                      {leadError && (
                        <p className="sm:col-span-2 text-xs text-rose-400 font-medium">{leadError}</p>
                      )}
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="submit"
                          className="px-6 py-3 text-sm font-semibold bg-[#D9B77A] text-[#0A090C] hover:bg-[#E7CA94] transition-colors cursor-pointer"
                        >
                          Agendar Prova Privada
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </section>

            <footer className="border-t border-[#D9B77A]/15 max-w-[1400px] mx-auto px-6 lg:px-12 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
              <span className="font-luxury-serif text-base text-[#F6F2EA]">Maison Lumière</span>
              <span>Alameda Gabriel Monteiro da Silva, 1420 · São Paulo</span>
              <span>© 2026 Maison Lumière Alta Joalheria</span>
            </footer>
          </div>
        )}

        {/* ================================================================= */}
        {/* TEMPLATE 1: ATELIER VÉRONA — Editorial Travertine Architecture    */}
        {/* ================================================================= */}
        {activeId === 'verona' && (
          <div className="min-h-full bg-[#F5F3EE] text-[#151412] font-dm-body pb-28">
            {/* Strict 3-zone Top Bar Contract */}
            <header className="sticky top-0 z-40 bg-[#F5F3EE]/95 border-b border-stone-300/80" style={{ backdropFilter: 'blur(10px)' }}>
              <div className="max-w-[1360px] mx-auto px-6 lg:px-12 h-20 flex items-center justify-between gap-8">
                <a
                  href="#verona-hero"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('verona-hero');
                  }}
                  className="font-editorial-serif text-2xl font-semibold tracking-tight text-[#151412] whitespace-nowrap shrink-0"
                >
                  Atelier Vérona
                </a>
                <nav className="hidden md:flex items-center gap-8 text-sm text-stone-600">
                  <button
                    type="button"
                    onClick={() => scrollToSection('verona-acervo')}
                    className="hover:text-[#151412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Residências
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('verona-metodo')}
                    className="hover:text-[#151412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Método
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('verona-resultados')}
                    className="hover:text-[#151412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Resultados
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('verona-visita')}
                    className="hover:text-[#151412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Contato
                  </button>
                </nav>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      triggerSofiaReaction(Sentiment.HAPPY);
                      scrollToSection('verona-visita');
                    }}
                    className="px-5 py-2.5 text-sm font-medium bg-[#151412] text-[#F5F3EE] hover:bg-[#9A5B2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Agendar Visita Privada
                  </button>
                </div>
              </div>
            </header>

            {/* Asymmetric Architectural Hero + Live 90° Walk-In Sofia */}
            <section id="verona-hero" className="max-w-[1360px] mx-auto px-6 lg:px-12 pt-12 pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-10">
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <span>Arquitetura Residencial Autoral</span>
                      <span aria-hidden="true">·</span>
                      <span>São Paulo & Rio de Janeiro</span>
                      <span aria-hidden="true">·</span>
                      <span>Coleção 2026</span>
                    </div>
                    <h1
                      className="font-editorial-serif font-semibold tracking-tight leading-[1.02] text-[#151412]"
                      style={{ fontSize: 'clamp(2.65rem, 5vw, 4.4rem)', textWrap: 'balance' }}
                    >
                      Residências esculpidas em pedra natural, luz e silêncio.
                    </h1>
                    <p className="text-base sm:text-lg text-stone-600 max-w-xl leading-relaxed">
                      Cada casa do acervo Vérona nasce do diálogo entre travertino romano, madeira
                      maciça e jardins maduros — pronta para morar, com privacidade absoluta e
                      arquitetura atemporal.
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          triggerSofiaReaction(Sentiment.HAPPY);
                          speakTopicIfLive(LANDING_STRICT_CONTEXTS.verona.greetingPrompt, true);
                        }}
                        className="px-6 py-3.5 text-sm font-medium bg-[#9A5B2F] text-white hover:bg-[#7E4823] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        Falar com a Arquiteta Curadora
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleReplayWalkIn}
                        className="px-5 py-3.5 text-sm font-medium border border-stone-300 text-[#151412] hover:border-[#151412] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Ver Sofia entrar em cena
                      </button>
                    </div>
                  </div>

                  {/* Full-bleed architectural photograph */}
                  <div className="relative overflow-hidden border border-stone-300/80 aspect-[16/9]">
                    <ResilientEditorialPhoto
                      src={activeTemplate.imageUrl}
                      alt={activeTemplate.imageAlt}
                      fallbackBg="linear-gradient(135deg, #D6CEC2 0%, #B7A995 100%)"
                      fallbackTitle="Pavilhão Travertino · Atelier Vérona"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/75 via-black/30 to-transparent text-white flex items-end justify-between gap-4">
                      <div>
                        <p className="text-xs text-stone-200">Destaque da Coleção · Entrega Imediata</p>
                        <p className="font-editorial-serif text-2xl font-semibold">
                          {veronaResidences[veronaPropertyIdx].name}
                        </p>
                      </div>
                      <span className="font-tabular-mono text-sm text-stone-100 whitespace-nowrap">
                        {veronaResidences[veronaPropertyIdx].price}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Sofia Monolithic Stage */}
                <div className="lg:col-span-5 flex flex-col justify-between bg-[#ECE8DF] border border-stone-300/80">
                  <InteractiveSofiaStage
                    templateId="verona"
                    config={effectiveSofiaConfig}
                    sentiment={sentiment}
                    walkTrigger={walkTrigger}
                    walkSide={walkSide}
                    walkStartMsRef={walkStartMsRef}
                    isWalking={isWalking}
                    onWalkComplete={handleWalkComplete}
                    handTrigger={handTrigger}
                    microTrigger={microTrigger}
                    cutCue={cutCue}
                    speechLabel={activeDebateCaption?.label ?? veronaResidences[veronaPropertyIdx].name}
                    speechText={activeDebateCaption?.text ?? veronaResidences[veronaPropertyIdx].speech}
                    strictContext={LANDING_STRICT_CONTEXTS.verona}
                    isDark={false}
                    accentHex="#9A5B2F"
                    accentInkHex="#FFFFFF"
                    mouseTargetRef={mouseTargetRef}
                    liveBridge={liveBridge}
                    onOpenSofiaConfig={handleOpenSofiaConfig}
                    landingProp={landingProp}
                    landingPropActionSeq={landingPropActionSeq}
                    onChangeLandingProp={handleSelectLandingProp}
                    onManipulateLandingProp={handleManipulateLandingProp}
                  />
                  {/* Interactive residence switcher driving Sofia live */}
                  <div id="verona-acervo" className="p-5 border-t border-stone-300/80 bg-[#F5F3EE]">
                    <p className="text-xs text-stone-500 mb-3">
                      Escolha uma residência para ouvir a apresentação da Sofia
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {veronaResidences.map((prop, idx) => (
                        <button
                          key={prop.name}
                          type="button"
                          onClick={() => {
                            setActiveDebateCaption(null);
                            setVeronaPropertyIdx(idx);
                            triggerSofiaReaction(idx === 0 ? Sentiment.HAPPY : Sentiment.SURPRISED);
                            triggerDirectorCut(idx === 1 ? 'close' : idx === 2 ? 'medium' : 'bust');
                            speakTopicIfLive(
                              `Como arquiteta especialista do Atelier Vérona, apresente em 2 frases a residência "${prop.name}" (${prop.meta}, ${prop.price}) destacando luz natural e materiais nobres.`
                            );
                          }}
                          className={`w-full text-left px-4 py-3 border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                            veronaPropertyIdx === idx
                              ? 'bg-[#151412] text-[#F5F3EE] border-[#151412]'
                              : 'bg-white text-[#151412] border-stone-300/80 hover:border-stone-500'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate">{prop.name}</div>
                            <div
                              className={`text-xs truncate ${
                                veronaPropertyIdx === idx ? 'text-stone-300' : 'text-stone-500'
                              }`}
                            >
                              {prop.meta}
                            </div>
                          </div>
                          <span className="font-tabular-mono text-xs shrink-0">{prop.price}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Thematic Live Debate with Sofia */}
            <ThematicDebateSection
              templateId="verona"
              activeTopicIdx={debateTopicIdx}
              onSelectTopic={setDebateTopicIdx}
              onStartDebate={handleDebateAction}
              isDark={false}
              accentHex="#9A5B2F"
              accentInkHex="#FFFFFF"
              headingClassName="font-editorial-serif text-[#151412]"
              sectionBgClass="bg-[#EFECE4]"
              cardBgClass="bg-[#F5F3EE]"
              borderClass="border-stone-300/80"
              mutedTextClass="text-stone-600"
            />

            {/* Full-width Architectural Proof Strip */}
            <section id="verona-resultados" className="border-y border-stone-300/80 bg-[#EFECE4]">
              <div className="max-w-[1360px] mx-auto px-6 lg:px-12 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                <div>
                  <div className="font-editorial-serif text-4xl font-semibold font-tabular-mono text-[#151412]">
                    18 obras
                  </div>
                  <p className="text-sm text-stone-600 mt-1">
                    Residências autorais entregues nos Jardins, Alto da Boa Vista e Arpoador
                  </p>
                </div>
                <div>
                  <div className="font-editorial-serif text-4xl font-semibold font-tabular-mono text-[#151412]">
                    100%
                  </div>
                  <p className="text-sm text-stone-600 mt-1">
                    Travertino natural, carvalho certificado e esquadrias acústicas sob medida
                  </p>
                </div>
                <div>
                  <div className="font-editorial-serif text-4xl font-semibold font-tabular-mono text-[#151412]">
                    3 / ano
                  </div>
                  <p className="text-sm text-stone-600 mt-1">
                    Limite anual de projetos para acompanhamento artesanal de cada detalhe
                  </p>
                </div>
                <div>
                  <div className="font-editorial-serif text-4xl font-semibold font-tabular-mono text-[#151412]">
                    +32%
                  </div>
                  <p className="text-sm text-stone-600 mt-1">
                    Valorização média em revenda frente a imóveis convencionais do mesmo bairro
                  </p>
                </div>
              </div>
            </section>

            {/* Architectural Philosophy */}
            <section id="verona-metodo" className="max-w-[1360px] mx-auto px-6 lg:px-12 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-xs text-[#9A5B2F] font-medium">Filosofia Construtiva</p>
                <h2
                  className="font-editorial-serif text-4xl font-semibold leading-tight text-[#151412]"
                  style={{ textWrap: 'balance' }}
                >
                  Arquitetura que atravessa gerações sem perder serenidade.
                </h2>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Projetamos casas para serem vividas em silêncio e luz natural. Cada ambiente
                  equilibra proporção, conforto térmico e integração orgânica com o paisagismo.
                </p>
              </div>
              <div className="lg:col-span-7 divide-y divide-stone-300/80 border-t border-b border-stone-300/80">
                <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <span className="sm:col-span-2 font-tabular-mono text-sm text-[#9A5B2F]">01.</span>
                  <div className="sm:col-span-10">
                    <h3 className="text-lg font-medium text-[#151412]">Estudo Solar e Ventilação</h3>
                    <p className="text-sm text-stone-600 mt-1">
                      Os grandes vãos e brises móveis acompanham a trajetória do sol ao longo do
                      ano, mantendo frescor natural e luz dourada em toda a área social.
                    </p>
                  </div>
                </div>
                <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <span className="sm:col-span-2 font-tabular-mono text-sm text-[#9A5B2F]">02.</span>
                  <div className="sm:col-span-10">
                    <h3 className="text-lg font-medium text-[#151412]">Matéria-Prima Selecionada na Origem</h3>
                    <p className="text-sm text-stone-600 mt-1">
                      Blocos de travertino romano, tábuas largas de carvalho e concreto aparente
                      moldado in loco garantem textura genuína e baixíssima manutenção.
                    </p>
                  </div>
                </div>
                <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <span className="sm:col-span-2 font-tabular-mono text-sm text-[#9A5B2F]">03.</span>
                  <div className="sm:col-span-10">
                    <h3 className="text-lg font-medium text-[#151412]">Entrega Pronta com Paisagismo Maduro</h3>
                    <p className="text-sm text-stone-600 mt-1">
                      “Entrar no Pavilhão Jardins no fim da tarde e ver a luz refletindo no
                      espelho d’água foi definitivo para nossa família.” — Mariana Ferraz,
                      Proprietária, São Paulo.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Minimalist Private Booking Form */}
            <section id="verona-visita" className="max-w-[1360px] mx-auto px-6 lg:px-12 pb-16">
              <div className="bg-white border border-stone-300/80 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-5 space-y-3">
                  <p className="text-xs text-[#9A5B2F] font-medium">Agendamento Privado</p>
                  <h2 className="font-editorial-serif text-3xl sm:text-4xl font-semibold text-[#151412]">
                    Solicite o dossiê completo da coleção.
                  </h2>
                  <p className="text-sm text-stone-600">
                    Resposta imediata com plantas baixas, memorial descritivo e horários exclusivos.
                  </p>
                </div>
                <div className="lg:col-span-7">
                  {leadSubmitted ? (
                    <div className="p-6 bg-[#F5F3EE] border border-[#9A5B2F]/40 space-y-2">
                      <div className="flex items-center gap-2 text-[#9A5B2F] font-medium text-sm">
                        <Check className="w-4 h-4" />
                        Dossiê reservado com sucesso
                      </div>
                      <p className="text-sm text-stone-700">
                        Obrigado, {leadName}. Sofia preparou o material de{' '}
                        <strong>{veronaResidences[veronaPropertyIdx].name}</strong> para{' '}
                        {leadContact}.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setLeadSubmitted(false);
                          setLeadName('');
                          setLeadContact('');
                          setLeadNote('');
                        }}
                        className="text-xs font-medium text-[#151412] underline pt-1 cursor-pointer"
                      >
                        Enviar outra solicitação
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleLeadSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-stone-600 mb-1.5" htmlFor="verona-name">
                          Nome completo
                        </label>
                        <input
                          id="verona-name"
                          type="text"
                          value={leadName}
                          onChange={(e) => setLeadName(e.target.value)}
                          placeholder="Ex: Henrique Vasconcelos"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#F5F3EE] border border-stone-300 text-[#151412] focus:outline-none focus:border-[#9A5B2F]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-stone-600 mb-1.5" htmlFor="verona-contact">
                          WhatsApp ou E-mail
                        </label>
                        <input
                          id="verona-contact"
                          type="text"
                          value={leadContact}
                          onChange={(e) => setLeadContact(e.target.value)}
                          placeholder="(11) 99999-0000 ou e-mail"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#F5F3EE] border border-stone-300 text-[#151412] focus:outline-none focus:border-[#9A5B2F]"
                        />
                      </div>
                      {leadError && (
                        <p className="sm:col-span-2 text-xs text-red-700 font-medium">{leadError}</p>
                      )}
                      <div className="sm:col-span-2 flex justify-end pt-1">
                        <button
                          type="submit"
                          className="px-6 py-3 text-sm font-medium bg-[#151412] text-white hover:bg-[#9A5B2F] transition-colors cursor-pointer"
                        >
                          Receber Dossiê Privado
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </section>

            {/* Quiet Footer */}
            <footer className="border-t border-stone-300/80 max-w-[1360px] mx-auto px-6 lg:px-12 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
              <span className="font-editorial-serif text-base text-[#151412]">Atelier Vérona</span>
              <span>Av. Europa, 840 · Jardins · São Paulo</span>
              <span>© 2026 Atelier Vérona · Todos os direitos reservados</span>
            </footer>
          </div>
        )}

        {/* ================================================================= */}
        {/* TEMPLATE 2: KINETIC LAB — Brutalist Mobility & Performance Launch */}
        {/* ================================================================= */}
        {activeId === 'kinetic' && (
          <div className="min-h-full bg-[#0B0C0E] text-[#F4F4F5] font-clean-sans pb-28">
            {/* Strict 3-zone Top Bar Contract */}
            <header className="sticky top-0 z-40 bg-[#0B0C0E]/95 border-b border-zinc-800/90" style={{ backdropFilter: 'blur(10px)' }}>
              <div className="max-w-[1360px] mx-auto px-6 lg:px-12 h-20 flex items-center justify-between gap-8">
                <a
                  href="#kinetic-hero"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('kinetic-hero');
                  }}
                  className="font-kinetic-display text-2xl font-bold tracking-wide text-white whitespace-nowrap shrink-0"
                >
                  KINETIC LAB
                </a>
                <nav className="hidden md:flex items-center gap-8 text-sm text-zinc-400">
                  <button
                    type="button"
                    onClick={() => scrollToSection('kinetic-specs')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Engenharia
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('kinetic-simulador')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Simulador
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('kinetic-provas')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Performance
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('kinetic-reserva')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Reserva
                  </button>
                </nav>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      triggerSofiaReaction(Sentiment.SURPRISED);
                      scrollToSection('kinetic-reserva');
                    }}
                    className="px-5 py-2.5 text-sm font-semibold bg-[#BEF264] text-[#0B0C0E] hover:bg-[#D9F99D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Reservar Test-Drive
                  </button>
                </div>
              </div>
            </header>

            {/* Monumental Hero */}
            <section id="kinetic-hero" className="max-w-[1360px] mx-auto px-6 lg:px-12 pt-10 pb-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-8">
                  <div className="space-y-5">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span>Lançamento GT-01 Elétrico</span>
                      <span aria-hidden="true">/</span>
                      <span>Arquitetura 800 Volts</span>
                      <span aria-hidden="true">/</span>
                      <span>680 km WLTP</span>
                    </div>
                    <h1
                      className="font-kinetic-display font-bold leading-[0.98] tracking-tight text-white"
                      style={{ fontSize: 'clamp(2.8rem, 5.4vw, 4.75rem)', textWrap: 'balance' }}
                    >
                      820 cavalos de torque instantâneo. 680 km de alcance real.
                    </h1>
                    <p className="text-base text-zinc-300 max-w-xl leading-relaxed tracking-[0.01em]">
                      O Kinetic GT-01 une chassi em alumínio aeroespacial, tração integral
                      dual-motor e recarga ultrarrápida em 18 minutos para cruzar rodovias com
                      desempenho de pista.
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          triggerSofiaReaction(Sentiment.HAPPY);
                          scrollToSection('kinetic-simulador');
                        }}
                        className="px-6 py-3.5 text-sm font-semibold bg-[#BEF264] text-[#0B0C0E] hover:bg-[#D9F99D] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        Simular Viagem no GT-01
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleReplayWalkIn}
                        className="px-5 py-3.5 text-sm font-medium border border-zinc-700 text-zinc-100 hover:border-zinc-400 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Rever entrada 90°
                      </button>
                    </div>
                  </div>

                  {/* Hero Automotive Studio Photography */}
                  <div className="relative overflow-hidden border border-zinc-800 aspect-[16/9]">
                    <ResilientEditorialPhoto
                      src={activeTemplate.imageUrl}
                      alt={activeTemplate.imageAlt}
                      fallbackBg="linear-gradient(135deg, #181A20 0%, #272B35 100%)"
                      fallbackTitle="Kinetic GT-01 · Pavilhão de Concreto"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-end justify-between gap-4">
                      <div>
                        <p className="text-xs text-zinc-300">Tração Integral Dual-Motor</p>
                        <p className="font-kinetic-display text-2xl font-bold text-white">
                          0 a 100 km/h em 2,9 segundos
                        </p>
                      </div>
                      <span className="font-tabular-mono text-sm text-[#BEF264] whitespace-nowrap">
                        820 cv · 800V
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Sofia Dark Concrete Stage */}
                <div className="lg:col-span-5 flex flex-col justify-between bg-[#13151A] border border-zinc-800">
                  <InteractiveSofiaStage
                    templateId="kinetic"
                    config={effectiveSofiaConfig}
                    sentiment={sentiment}
                    walkTrigger={walkTrigger}
                    walkSide={walkSide}
                    walkStartMsRef={walkStartMsRef}
                    isWalking={isWalking}
                    onWalkComplete={handleWalkComplete}
                    handTrigger={handTrigger}
                    microTrigger={microTrigger}
                    cutCue={cutCue}
                    speechLabel={activeDebateCaption?.label ?? 'Especialista de Produto · GT-01'}
                    speechText={activeDebateCaption?.text ?? kineticSpeech}
                    strictContext={LANDING_STRICT_CONTEXTS.kinetic}
                    isDark
                    accentHex="#BEF264"
                    accentInkHex="#0B0C0E"
                    mouseTargetRef={mouseTargetRef}
                    liveBridge={liveBridge}
                    onOpenSofiaConfig={handleOpenSofiaConfig}
                    landingProp={landingProp}
                    landingPropActionSeq={landingPropActionSeq}
                    onChangeLandingProp={handleSelectLandingProp}
                    onManipulateLandingProp={handleManipulateLandingProp}
                  />
                  <div className="p-5 border-t border-zinc-800 flex flex-wrap gap-2">
                    {[
                      { label: 'Autonomia 680 km', s: Sentiment.HAPPY, cut: 'bust' as LandingCameraCut },
                      { label: 'Recarga 18 min', s: Sentiment.SURPRISED, cut: 'close' as LandingCameraCut },
                      { label: 'Garantia 8 anos', s: Sentiment.NEUTRAL, cut: 'medium' as LandingCameraCut },
                    ].map((btn) => (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={() => {
                          setActiveDebateCaption(null);
                          triggerSofiaReaction(btn.s);
                          triggerDirectorCut(btn.cut);
                          speakTopicIfLive(
                            `Como especialista do Kinetic Lab GT-01, explique em 2 frases diretas o destaque "${btn.label}".`,
                            true
                          );
                        }}
                        className="px-3.5 py-2 text-xs font-medium bg-zinc-900 border border-zinc-700 text-zinc-200 hover:border-[#BEF264] hover:text-[#BEF264] transition-colors cursor-pointer"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Thematic Live Debate with Sofia */}
            <ThematicDebateSection
              templateId="kinetic"
              activeTopicIdx={debateTopicIdx}
              onSelectTopic={setDebateTopicIdx}
              onStartDebate={handleDebateAction}
              isDark
              accentHex="#BEF264"
              accentInkHex="#0B0C0E"
              headingClassName="font-kinetic-display text-white"
              sectionBgClass="bg-[#0F1115]"
              cardBgClass="bg-[#13151A]"
              borderClass="border-zinc-800"
              mutedTextClass="text-zinc-400"
            />

            {/* Interactive GT-01 Road Trip & Range Calculator */}
            <section id="kinetic-simulador" className="max-w-[1360px] mx-auto px-6 lg:px-12 py-14 border-t border-zinc-800/90">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 bg-[#13151A] border border-zinc-800 p-8 space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#BEF264] font-medium">Simulador de Estrada · GT-01</p>
                      <h2 className="font-kinetic-display text-3xl sm:text-4xl font-bold text-white mt-1">
                        Calcule autonomia e recarga na sua rota
                      </h2>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-zinc-400 block">Distância da viagem</span>
                      <span className="font-tabular-mono text-2xl font-semibold text-[#BEF264]">
                        {kineticTripKm.toLocaleString('pt-BR')} km
                      </span>
                    </div>
                  </div>
                  <div>
                    <input
                      type="range"
                      min={150}
                      max={950}
                      step={10}
                      value={kineticTripKm}
                      onChange={(e) => {
                        setActiveDebateCaption(null);
                        setKineticTripKm(Number(e.target.value));
                        setMicroTrigger((n) => n + 1);
                      }}
                      aria-label="Distância da viagem em quilômetros"
                      className="w-full accent-[#BEF264] cursor-pointer"
                    />
                    <div className="flex justify-between font-tabular-mono text-xs text-zinc-500 mt-1.5">
                      <span>150 km · Interior</span>
                      <span>440 km · SP–Rio</span>
                      <span>950 km · Longa Estrada</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="p-4 bg-[#0B0C0E] border border-zinc-800">
                      <div className="font-tabular-mono text-3xl font-semibold text-white">
                        {kineticStops === 0 ? '0 paradas' : `${kineticChargeMinutes} min`}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                        {kineticStops === 0 ? 'Trajeto direto sem recarga' : '1 parada rápida em 800V'}
                      </p>
                    </div>
                    <div className="p-4 bg-[#0B0C0E] border border-zinc-800">
                      <div className="font-tabular-mono text-3xl font-semibold text-[#BEF264]">
                        R$ {kineticEnergyCost.toLocaleString('pt-BR')}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">Energia estimada na rota</p>
                    </div>
                    <div className="p-4 bg-[#0B0C0E] border border-zinc-800">
                      <div className="font-tabular-mono text-3xl font-semibold text-white">
                        R$ {kineticV8Savings.toLocaleString('pt-BR')}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">Economia vs esportivo V8</p>
                    </div>
                  </div>
                </div>

                <div id="kinetic-specs" className="lg:col-span-5 bg-[#13151A] border border-zinc-800 p-8 flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-xs text-zinc-400">Ficha de Engenharia</p>
                    <h3 className="font-kinetic-display text-3xl font-bold text-white mt-1">
                      Números medidos em pista
                    </h3>
                  </div>
                  <div className="space-y-4 text-sm">
                    <div className="flex items-baseline justify-between border-b border-zinc-800 pb-3">
                      <span className="text-zinc-300">Aceleração 0 a 100 km/h</span>
                      <span className="font-tabular-mono font-semibold text-[#BEF264]">2,9 seg</span>
                    </div>
                    <div className="flex items-baseline justify-between border-b border-zinc-800 pb-3">
                      <span className="text-zinc-300">Recarga 10% a 80% (800V)</span>
                      <span className="font-tabular-mono font-semibold text-white">18 min</span>
                    </div>
                    <div className="flex items-baseline justify-between border-b border-zinc-800 pb-3">
                      <span className="text-zinc-300">Garantia do conjunto de baterias</span>
                      <span className="font-tabular-mono font-semibold text-white">8 anos / 200 mil km</span>
                    </div>
                  </div>
                  <p id="kinetic-provas" className="text-xs text-zinc-400 leading-relaxed">
                    “A vetorização independente de torque nas quatro rodas faz o GT-01 contornar
                    curvas de alta com uma precisão que surpreende até quem pilota V8 há vinte
                    anos.” — Bruno Salgado, Piloto Chefe de Desenvolvimento, Kinetic Lab.
                  </p>
                </div>
              </div>
            </section>

            {/* Validated Reservation Form */}
            <section id="kinetic-reserva" className="max-w-[1360px] mx-auto px-6 lg:px-12 pb-16">
              <div className="bg-[#13151A] border border-zinc-800 p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-2">
                  <h2 className="font-kinetic-display text-3xl sm:text-4xl font-bold text-white">
                    Agende seu test-drive em pista
                  </h2>
                  <p className="text-sm text-zinc-400">
                    Receba o convite de pista do GT-01 e a previsão personalizada de entrega.
                  </p>
                </div>
                <div className="lg:col-span-7">
                  {leadSubmitted ? (
                    <div className="p-5 bg-[#0B0C0E] border border-[#BEF264]/50 space-y-2">
                      <div className="flex items-center gap-2 text-[#BEF264] text-sm font-semibold">
                        <Check className="w-4 h-4" />
                        Reserva confirmada na fila prioritária
                      </div>
                      <p className="text-sm text-zinc-300">
                        Tudo certo, {leadName}. Enviamos o passe do Kinetic GT-01 para {leadContact}.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleLeadSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        type="text"
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        placeholder="Seu nome"
                        aria-label="Seu nome"
                        className="px-4 py-3 text-sm bg-[#0B0C0E] border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-[#BEF264]"
                      />
                      <input
                        type="text"
                        value={leadContact}
                        onChange={(e) => setLeadContact(e.target.value)}
                        placeholder="E-mail ou WhatsApp com DDD"
                        aria-label="E-mail ou WhatsApp"
                        className="px-4 py-3 text-sm bg-[#0B0C0E] border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-[#BEF264]"
                      />
                      {leadError && (
                        <p className="sm:col-span-2 text-xs text-red-400 font-medium">{leadError}</p>
                      )}
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="submit"
                          className="px-6 py-3 text-sm font-semibold bg-[#BEF264] text-[#0B0C0E] hover:bg-[#D9F99D] transition-colors cursor-pointer"
                        >
                          Confirmar Reserva
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </section>

            <footer className="border-t border-zinc-800 max-w-[1360px] mx-auto px-6 lg:px-12 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
              <span className="font-kinetic-display text-base text-white">KINETIC LAB</span>
              <span>Pista de Testes · Indaiatuba & São Paulo</span>
              <span>© 2026 Kinetic Lab Mobility</span>
            </footer>
          </div>
        )}

        {/* ================================================================= */}
        {/* TEMPLATE 3: MONOLITH STUDIO — Spatial Editorial Dark-Room         */}
        {/* ================================================================= */}
        {activeId === 'monolith' && (
          <div className="min-h-full bg-[#0E0E10] text-[#F4F4F5] font-dm-body pb-28">
            {/* Strict 3-zone Top Bar Contract */}
            <header className="sticky top-0 z-40 bg-[#0E0E10]/95 border-b border-zinc-800/80" style={{ backdropFilter: 'blur(10px)' }}>
              <div className="max-w-[1360px] mx-auto px-6 lg:px-12 h-20 flex items-center justify-between gap-8">
                <a
                  href="#monolith-hero"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('monolith-hero');
                  }}
                  className="font-monolith-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
                >
                  Monolith Studio
                </a>
                <nav className="hidden md:flex items-center gap-8 text-sm text-zinc-400">
                  <button
                    type="button"
                    onClick={() => scrollToSection('monolith-capitulos')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Capacidades
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('monolith-cases')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cases
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('monolith-briefing')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Briefing
                  </button>
                  <button
                    type="button"
                    onClick={handleReplayWalkIn}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Entrada 90°
                  </button>
                </nav>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      triggerSofiaReaction(Sentiment.HAPPY);
                      scrollToSection('monolith-briefing');
                    }}
                    className="px-5 py-2.5 text-sm font-medium bg-[#E14424] text-white hover:bg-[#C6371A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Iniciar Projeto
                  </button>
                </div>
              </div>
            </header>

            {/* Broken-Grid Magazine Hero */}
            <section id="monolith-hero" className="max-w-[1360px] mx-auto px-6 lg:px-12 pt-12 pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-10">
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span>Design Industrial & Interiores</span>
                      <span aria-hidden="true">·</span>
                      <span>São Paulo / Lisboa</span>
                    </div>
                    <h1
                      className="font-monolith-display font-bold tracking-tight leading-[1.03] text-white"
                      style={{ fontSize: 'clamp(2.5rem, 4.8vw, 4.25rem)', textWrap: 'balance' }}
                    >
                      Mobiliário monolítico e arquitetura feitos para durar décadas.
                    </h1>
                    <p className="text-base sm:text-lg text-zinc-300 max-w-xl leading-relaxed tracking-[0.01em]">
                      Desenhamos mesas estruturais em alumínio escovado, carvalho maciço e espaços
                      em concreto aparente para galerias, residências e estúdios autorais.
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          triggerSofiaReaction(Sentiment.HAPPY);
                          scrollToSection('monolith-briefing');
                        }}
                        className="px-6 py-3.5 text-sm font-medium bg-[#E14424] text-white hover:bg-[#C6371A] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        Encomendar Projeto Sob Medida
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollToSection('monolith-capitulos')}
                        className="px-5 py-3.5 text-sm font-medium border border-zinc-700 text-zinc-200 hover:border-zinc-400 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Explorar Coleções
                      </button>
                    </div>
                  </div>

                  <div className="relative overflow-hidden border border-zinc-800 aspect-[16/9]">
                    <ResilientEditorialPhoto
                      src={activeTemplate.imageUrl}
                      alt={activeTemplate.imageAlt}
                      fallbackBg="linear-gradient(135deg, #1B1B1F 0%, #2C2C32 100%)"
                      fallbackTitle="Monolith Studio · Estúdio Principal"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Live Sofia Creative Director Stage */}
                <div className="lg:col-span-5 flex flex-col justify-between bg-[#151519] border border-zinc-800">
                  <InteractiveSofiaStage
                    templateId="monolith"
                    config={effectiveSofiaConfig}
                    sentiment={sentiment}
                    walkTrigger={walkTrigger}
                    walkSide={walkSide}
                    walkStartMsRef={walkStartMsRef}
                    isWalking={isWalking}
                    onWalkComplete={handleWalkComplete}
                    handTrigger={handTrigger}
                    microTrigger={microTrigger}
                    cutCue={cutCue}
                    speechLabel={
                      activeDebateCaption?.label ??
                      `${monolithChapters[monolithChapterIdx].num} ${monolithChapters[monolithChapterIdx].title}`
                    }
                    speechText={activeDebateCaption?.text ?? monolithChapters[monolithChapterIdx].speech}
                    strictContext={LANDING_STRICT_CONTEXTS.monolith}
                    isDark
                    accentHex="#E14424"
                    accentInkHex="#FFFFFF"
                    mouseTargetRef={mouseTargetRef}
                    liveBridge={liveBridge}
                    onOpenSofiaConfig={handleOpenSofiaConfig}
                    landingProp={landingProp}
                    landingPropActionSeq={landingPropActionSeq}
                    onChangeLandingProp={handleSelectLandingProp}
                    onManipulateLandingProp={handleManipulateLandingProp}
                  />
                  <div className="p-5 border-t border-zinc-800 space-y-2">
                    <p className="text-xs text-zinc-400">Selecione um capítulo para ouvir sobre materiais e processo</p>
                    <div className="grid grid-cols-3 gap-2">
                      {monolithChapters.map((ch, idx) => (
                        <button
                          key={ch.num}
                          type="button"
                          onClick={() => {
                            setActiveDebateCaption(null);
                            setMonolithChapterIdx(idx);
                            triggerSofiaReaction(idx === 1 ? Sentiment.SURPRISED : Sentiment.HAPPY);
                            triggerDirectorCut(idx === 1 ? 'close' : idx === 2 ? 'medium' : 'bust');
                            speakTopicIfLive(
                              `Como diretora de design industrial do Monolith Studio, explique em 2 frases o capítulo "${ch.title}": ${ch.detail}`
                            );
                          }}
                          className={`px-3 py-2.5 text-xs font-medium border transition-colors text-left cursor-pointer ${
                            monolithChapterIdx === idx
                              ? 'bg-[#E14424] border-[#E14424] text-white'
                              : 'bg-[#0E0E10] border-zinc-800 text-zinc-300 hover:border-zinc-500'
                          }`}
                        >
                          <span className="font-tabular-mono block opacity-80">{ch.num}</span>
                          <span className="truncate block">{ch.title.split(' ')[0]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Thematic Live Debate with Sofia */}
            <ThematicDebateSection
              templateId="monolith"
              activeTopicIdx={debateTopicIdx}
              onSelectTopic={setDebateTopicIdx}
              onStartDebate={handleDebateAction}
              isDark
              accentHex="#E14424"
              accentInkHex="#FFFFFF"
              headingClassName="font-monolith-display text-white"
              sectionBgClass="bg-[#111114]"
              cardBgClass="bg-[#151519]"
              borderClass="border-zinc-800"
              mutedTextClass="text-zinc-400"
            />

            {/* Numbered Editorial Chapters + Claim-Adjacent Cases */}
            <section id="monolith-capitulos" className="max-w-[1360px] mx-auto px-6 lg:px-12 py-14 border-t border-zinc-800">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {monolithChapters.map((ch, idx) => (
                  <button
                    key={ch.num}
                    type="button"
                    onClick={() => {
                      setMonolithChapterIdx(idx);
                      triggerSofiaReaction(Sentiment.HAPPY);
                    }}
                    className={`text-left p-7 border transition-colors cursor-pointer ${
                      idx === 0 ? 'lg:col-span-6' : 'lg:col-span-3'
                    } ${
                      monolithChapterIdx === idx
                        ? 'bg-[#17171C] border-[#E14424]'
                        : 'bg-[#121215] border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <span className="font-tabular-mono text-sm text-[#E14424]">{ch.num}</span>
                    <h3 className="font-monolith-display text-2xl font-semibold text-white mt-3">
                      {ch.title}
                    </h3>
                    <p className="text-sm text-zinc-400 mt-3 leading-relaxed">{ch.detail}</p>
                    <p className="font-tabular-mono text-xs text-zinc-200 mt-5 pt-4 border-t border-zinc-800">
                      {ch.metric}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            <section id="monolith-cases" className="max-w-[1360px] mx-auto px-6 lg:px-12 pb-16">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-zinc-800 pt-12">
                <div className="space-y-3">
                  <div className="font-tabular-mono text-4xl font-semibold text-white">42 projetos</div>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    “A mesa monolítica de 4,2 metros em alumínio escovado virou a peça central da
                    nossa galeria. Depois de cinco anos de uso diário, o brilho acetinado só ficou
                    mais bonito.”
                  </p>
                  <p className="text-xs text-zinc-500">
                    Camila Nogueira · Curadora · Galeria Nogueira, São Paulo
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="font-tabular-mono text-4xl font-semibold text-[#E14424]">25 anos</div>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    “A precisão das dobras sem solda e o encontro do carvalho maciço com o concreto
                    aparente transformaram completamente a acústica e a calma do nosso estúdio.”
                  </p>
                  <p className="text-xs text-zinc-500">
                    Diego Albuquerque · Sócio-Fundador · Casa Kora Arquitetura, Lisboa
                  </p>
                </div>
              </div>
            </section>

            {/* Briefing Express Form */}
            <section id="monolith-briefing" className="max-w-[1360px] mx-auto px-6 lg:px-12 pb-16">
              <div className="bg-[#151519] border border-zinc-800 p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 space-y-2">
                  <p className="text-xs text-[#E14424] font-medium">Atelier Sob Encomenda</p>
                  <h2 className="font-monolith-display text-3xl font-bold text-white">
                    Desenhe sua peça ou espaço conosco.
                  </h2>
                  <p className="text-sm text-zinc-400">
                    Retornamos em até 24h úteis com estudo de medidas, amostras de metal e madeira
                    e cronograma de marcenaria.
                  </p>
                </div>
                <div className="lg:col-span-7">
                  {leadSubmitted ? (
                    <div className="p-6 bg-[#0E0E10] border border-[#E14424]/60 space-y-2">
                      <div className="flex items-center gap-2 text-[#E14424] text-sm font-medium">
                        <Check className="w-4 h-4" />
                        Briefing recebido pela equipe Monolith
                      </div>
                      <p className="text-sm text-zinc-300">
                        Obrigado, {leadName}. Vamos enviar o estudo inicial de medidas e amostras para{' '}
                        {leadContact}.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleLeadSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        type="text"
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        placeholder="Nome e empresa"
                        aria-label="Nome e empresa"
                        className="px-4 py-3 text-sm bg-[#0E0E10] border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-[#E14424]"
                      />
                      <input
                        type="text"
                        value={leadContact}
                        onChange={(e) => setLeadContact(e.target.value)}
                        placeholder="E-mail corporativo ou WhatsApp"
                        aria-label="E-mail corporativo ou WhatsApp"
                        className="px-4 py-3 text-sm bg-[#0E0E10] border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-[#E14424]"
                      />
                      <input
                        type="text"
                        value={leadNote}
                        onChange={(e) => setLeadNote(e.target.value)}
                        placeholder="Peça ou ambiente que deseja projetar (opcional)"
                        aria-label="Peça ou ambiente que deseja projetar"
                        className="sm:col-span-2 px-4 py-3 text-sm bg-[#0E0E10] border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-[#E14424]"
                      />
                      {leadError && (
                        <p className="sm:col-span-2 text-xs text-red-400 font-medium">{leadError}</p>
                      )}
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="submit"
                          className="px-6 py-3 text-sm font-medium bg-[#E14424] text-white hover:bg-[#C6371A] transition-colors cursor-pointer"
                        >
                          Enviar Briefing
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </section>

            <footer className="border-t border-zinc-800 max-w-[1360px] mx-auto px-6 lg:px-12 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
              <span className="font-monolith-display text-sm text-white">Monolith Studio</span>
              <span>contato@monolith.studio · São Paulo & Lisboa</span>
              <span>© 2026 Monolith Studio</span>
            </footer>
          </div>
        )}

        {/* ================================================================= */}
        {/* TEMPLATE 4: SOLARÉ BOTÂNICA — Daylight Flagship Retail & Rituals  */}
        {/* ================================================================= */}
        {activeId === 'solare' && (
          <div className="min-h-full bg-[#FAF9F6] text-[#1C1917] font-clean-sans pb-28">
            {/* Strict 3-zone Top Bar Contract */}
            <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 border-b border-stone-200" style={{ backdropFilter: 'blur(10px)' }}>
              <div className="max-w-[1360px] mx-auto px-6 lg:px-12 h-20 flex items-center justify-between gap-8">
                <a
                  href="#solare-hero"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('solare-hero');
                  }}
                  className="font-luxury-serif text-2xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
                >
                  Solaré Botânica
                </a>
                <nav className="hidden md:flex items-center gap-8 text-sm text-stone-600">
                  <button
                    type="button"
                    onClick={() => scrollToSection('solare-diagnostico')}
                    className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Diagnóstico
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('solare-formulas')}
                    className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Fórmulas
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('solare-prova')}
                    className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Estudos
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('solare-amostra')}
                    className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Consultoria
                  </button>
                </nav>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      triggerSofiaReaction(Sentiment.HAPPY);
                      scrollToSection('solare-amostra');
                    }}
                    className="px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white hover:bg-[#173C2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Montar Meu Ritual
                  </button>
                </div>
              </div>
            </header>

            {/* Sunlit Flagship Hero */}
            <section id="solare-hero" className="max-w-[1360px] mx-auto px-6 lg:px-12 pt-12 pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-10">
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <span>Skincare Botânico Brasileiro</span>
                      <span aria-hidden="true">·</span>
                      <span>Dermatologicamente Testado</span>
                      <span aria-hidden="true">·</span>
                      <span>Fórmulas Limpas</span>
                    </div>
                    <h1
                      className="font-luxury-serif font-semibold tracking-tight leading-[1.05] text-[#1C1917]"
                      style={{ fontSize: 'clamp(2.45rem, 4.6vw, 4.1rem)', textWrap: 'balance' }}
                    >
                      Alta concentração botânica com eficácia clínica comprovada.
                    </h1>
                    <p className="text-base sm:text-lg text-stone-600 max-w-xl leading-relaxed">
                      Extratos brasileiros estabilizados em laboratório — camu-camu, ácido
                      poliglutâmico e ceramidas vegetais — pensados para devolver viço e proteger a
                      barreira cutânea sem sensibilizar.
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          triggerSofiaReaction(Sentiment.HAPPY);
                          scrollToSection('solare-diagnostico');
                        }}
                        className="px-6 py-3.5 text-sm font-medium bg-[#1F4E3D] text-white hover:bg-[#173C2F] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        Escolher Meu Ritual
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleReplayWalkIn}
                        className="px-5 py-3.5 text-sm font-medium border border-stone-300 text-[#1C1917] hover:border-[#1F4E3D] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Ver Sofia chegar na boutique
                      </button>
                    </div>
                  </div>

                  <div className="relative overflow-hidden border border-stone-200 aspect-[16/9]">
                    <ResilientEditorialPhoto
                      src={activeTemplate.imageUrl}
                      alt={activeTemplate.imageAlt}
                      fallbackBg="linear-gradient(135deg, #ECEBE4 0%, #D9D5C7 100%)"
                      fallbackTitle="Coleção Âmbar · Solaré Botânica"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Live Sofia Boutique Specialist */}
                <div className="lg:col-span-5 flex flex-col justify-between bg-[#EFECE5] border border-stone-200">
                  <InteractiveSofiaStage
                    templateId="solare"
                    config={effectiveSofiaConfig}
                    sentiment={sentiment}
                    walkTrigger={walkTrigger}
                    walkSide={walkSide}
                    walkStartMsRef={walkStartMsRef}
                    isWalking={isWalking}
                    onWalkComplete={handleWalkComplete}
                    handTrigger={handTrigger}
                    microTrigger={microTrigger}
                    cutCue={cutCue}
                    speechLabel={
                      activeDebateCaption?.label ?? `Protocolo · ${solareGoals[solareGoalIdx].name}`
                    }
                    speechText={activeDebateCaption?.text ?? solareGoals[solareGoalIdx].speech}
                    strictContext={LANDING_STRICT_CONTEXTS.solare}
                    isDark={false}
                    accentHex="#1F4E3D"
                    accentInkHex="#FFFFFF"
                    mouseTargetRef={mouseTargetRef}
                    liveBridge={liveBridge}
                    onOpenSofiaConfig={handleOpenSofiaConfig}
                    landingProp={landingProp}
                    landingPropActionSeq={landingPropActionSeq}
                    onChangeLandingProp={handleSelectLandingProp}
                    onManipulateLandingProp={handleManipulateLandingProp}
                  />
                  <div id="solare-diagnostico" className="p-5 border-t border-stone-200 bg-[#FAF9F6] space-y-3">
                    <p className="text-xs text-stone-500">
                      Qual é a prioridade da sua pele hoje?
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {solareGoals.map((goal, idx) => (
                        <button
                          key={goal.name}
                          type="button"
                          onClick={() => {
                            setActiveDebateCaption(null);
                            setSolareGoalIdx(idx);
                            triggerSofiaReaction(idx === 1 ? Sentiment.SURPRISED : Sentiment.HAPPY);
                            triggerDirectorCut(idx === 1 ? 'close' : idx === 2 ? 'medium' : 'bust');
                            speakTopicIfLive(
                              `Como especialista da Solaré Botânica, recomende em 2 frases o protocolo "${goal.name}" (${goal.formula}, ${goal.price}) e explique como usar.`
                            );
                          }}
                          className={`text-left px-4 py-3 border transition-colors cursor-pointer ${
                            solareGoalIdx === idx
                              ? 'bg-[#1F4E3D] text-white border-[#1F4E3D]'
                              : 'bg-white text-[#1C1917] border-stone-200 hover:border-[#1F4E3D]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-medium">{goal.name}</span>
                            <span className="font-tabular-mono text-xs opacity-85">{goal.price}</span>
                          </div>
                          <div
                            className={`text-xs mt-0.5 ${
                              solareGoalIdx === idx ? 'text-emerald-100' : 'text-stone-500'
                            }`}
                          >
                            {goal.formula}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Thematic Live Debate with Sofia */}
            <ThematicDebateSection
              templateId="solare"
              activeTopicIdx={debateTopicIdx}
              onSelectTopic={setDebateTopicIdx}
              onStartDebate={handleDebateAction}
              isDark={false}
              accentHex="#1F4E3D"
              accentInkHex="#FFFFFF"
              headingClassName="font-luxury-serif text-[#1C1917]"
              sectionBgClass="bg-[#F3F1EA]"
              cardBgClass="bg-[#FAF9F6]"
              borderClass="border-stone-200"
              mutedTextClass="text-stone-600"
            />

            {/* Formulas & Clinical Proof */}
            <section id="solare-formulas" className="border-y border-stone-200 bg-[#F3F1EA]">
              <div id="solare-prova" className="max-w-[1360px] mx-auto px-6 lg:px-12 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
                <div className="space-y-2">
                  <div className="font-luxury-serif text-4xl font-semibold font-tabular-mono text-[#1F4E3D]">
                    94%
                  </div>
                  <h3 className="text-base font-medium text-[#1C1917]">Mais luminosidade em 14 dias</h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Resultado observado em estudo dermatológico independente com uso diário do
                    concentrado de Camu-Camu estabilizado a 15%.
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="font-luxury-serif text-4xl font-semibold font-tabular-mono text-[#1F4E3D]">
                    72h
                  </div>
                  <h3 className="text-base font-medium text-[#1C1917]">Hidratação contínua de barreira</h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Ácido poliglutâmico e esqualano de oliva retêm água nas camadas superficiais
                    sem pesar nem obstruir poros.
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="font-luxury-serif text-4xl font-semibold font-tabular-mono text-[#1F4E3D]">
                    0%
                  </div>
                  <h3 className="text-base font-medium text-[#1C1917]">Fragrância sintética ou parabenos</h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    “Criamos cada fórmula para peles sensíveis que querem resultado real sem abrir
                    mão do toque leve e botânico.” — Dra. Helena Duarte, Formuladora, Solaré Botânica.
                  </p>
                </div>
              </div>
            </section>

            {/* Consultation Form */}
            <section id="solare-amostra" className="max-w-[1360px] mx-auto px-6 lg:px-12 py-16">
              <div className="bg-white border border-stone-200 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-2">
                  <p className="text-xs text-[#1F4E3D] font-medium">Kit Descoberta Personalizado</p>
                  <h2 className="font-luxury-serif text-3xl font-semibold text-[#1C1917]">
                    Receba seu protocolo {solareGoals[solareGoalIdx].name}.
                  </h2>
                  <p className="text-sm text-stone-600">
                    Enviamos o guia de uso manhã/noite e um cupom exclusivo da primeira compra.
                  </p>
                </div>
                <div className="lg:col-span-7">
                  {leadSubmitted ? (
                    <div className="p-6 bg-[#FAF9F6] border border-[#1F4E3D]/40 space-y-2">
                      <div className="flex items-center gap-2 text-[#1F4E3D] text-sm font-medium">
                        <Check className="w-4 h-4" />
                        Protocolo enviado com sucesso
                      </div>
                      <p className="text-sm text-stone-700">
                        Pronto, {leadName}. Sofia enviou o plano de{' '}
                        <strong>{solareGoals[solareGoalIdx].name}</strong> para {leadContact}.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleLeadSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        type="text"
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        placeholder="Seu nome"
                        aria-label="Seu nome"
                        className="px-4 py-3 text-sm bg-[#FAF9F6] border border-stone-300 text-[#1C1917] focus:outline-none focus:border-[#1F4E3D]"
                      />
                      <input
                        type="text"
                        value={leadContact}
                        onChange={(e) => setLeadContact(e.target.value)}
                        placeholder="E-mail ou WhatsApp"
                        aria-label="E-mail ou WhatsApp"
                        className="px-4 py-3 text-sm bg-[#FAF9F6] border border-stone-300 text-[#1C1917] focus:outline-none focus:border-[#1F4E3D]"
                      />
                      {leadError && (
                        <p className="sm:col-span-2 text-xs text-red-700 font-medium">{leadError}</p>
                      )}
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="submit"
                          className="px-6 py-3 text-sm font-medium bg-[#1F4E3D] text-white hover:bg-[#173C2F] transition-colors cursor-pointer"
                        >
                          Receber Meu Protocolo
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </section>

            <footer className="border-t border-stone-200 max-w-[1360px] mx-auto px-6 lg:px-12 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
              <span className="font-luxury-serif text-base text-[#1C1917]">Solaré Botânica</span>
              <span>Rua Oscar Freire, 412 · São Paulo</span>
              <span>© 2026 Solaré Botânica</span>
            </footer>
          </div>
        )}

        {/* =================================================================
            CUSTOM LANDING PAGE — CREATED LIVE IN GEAR PANEL WITH PRODUCT MANIPULATION
           ================================================================= */}
        {activeId === 'custom' && (() => {
          const activeProd =
            effectiveCustomConfig.products[customProductIdx] ?? effectiveCustomConfig.products[0];
          const isDarkCustom = customThemeSpec.isDark;
          const customSpeech = activeProd
            ? activeProd.sofiaPitch
            : effectiveCustomConfig.openingSpeech;

          const handleSelectCustomProduct = (idx: number) => {
            const prod = effectiveCustomConfig.products[idx];
            if (!prod) return;
            setCustomProductIdx(idx);
            setLandingProp(prod.prop);
            setLandingPropActionSeq((n) => n + 1);
            triggerSofiaReaction(Sentiment.HAPPY);
            if (prod.prop === 'diamond-ring-hand' && effectiveCustomConfig.autoRingZoom) {
              triggerDirectorCut('ring-zoom');
            } else {
              triggerDirectorCut('bust');
            }
            if (
              liveBridge &&
              (liveBridge.status === AgentStatus.LISTENING ||
                liveBridge.status === AgentStatus.SPEAKING ||
                liveBridge.status === AgentStatus.THINKING)
            ) {
              liveBridge.onSendLiveMessage(
                `Apresente ao visitante o produto "${prod.name}" (${prod.price}): ${prod.sofiaPitch}`
              );
            }
          };

          return (
            <div
              className="min-h-full font-clean-sans transition-colors"
              style={{
                backgroundColor: customThemeSpec.surfaceHex,
                color: customThemeSpec.inkHex,
              }}
            >
              {/* Clean Editorial Top Navigation */}
              <header
                className="sticky top-0 z-30 border-b backdrop-blur-md"
                style={{
                  backgroundColor: isDarkCustom
                    ? 'rgba(10, 10, 14, 0.88)'
                    : 'rgba(247, 243, 236, 0.90)',
                  borderColor: customThemeSpec.borderHex,
                }}
              >
                <div className="max-w-[1360px] mx-auto px-6 lg:px-12 h-16 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <span className="font-luxury-serif text-xl sm:text-2xl tracking-tight font-medium">
                      {effectiveCustomConfig.brand}
                    </span>
                    <span
                      className="hidden sm:inline text-xs ml-3"
                      style={{ color: customThemeSpec.mutedHex }}
                    >
                      {effectiveCustomConfig.segment}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => scrollToSection('custom-products')}
                      className="hidden md:inline text-xs font-medium hover:opacity-80 transition-opacity whitespace-nowrap cursor-pointer"
                      style={{ color: customThemeSpec.mutedHex }}
                    >
                      Produtos na Mão
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('custom-contact')}
                      className="px-4 py-2 text-xs font-semibold rounded-sm transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: customThemeSpec.accentHex,
                        color: customThemeSpec.accentInkHex,
                      }}
                    >
                      {effectiveCustomConfig.primaryCtaLabel}
                    </button>
                  </div>
                </div>
              </header>

              {/* Sofia-Centered Hero with Parallax & Product Manipulation */}
              <section className="relative overflow-hidden">
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: isDarkCustom
                      ? `radial-gradient(ellipse 68% 60% at 50% 24%, ${customThemeSpec.accentHex}24 0%, transparent 72%)`
                      : `radial-gradient(ellipse 68% 60% at 50% 24%, ${customThemeSpec.accentHex}18 0%, transparent 72%)`,
                    transform: `translate3d(${(parallaxPointer.x * -14).toFixed(1)}px, ${(
                      parallaxPointer.y * -10 +
                      Math.min(scrollY * 0.14, 80)
                    ).toFixed(1)}px, 0)`,
                  }}
                />

                <div className="relative max-w-[1360px] mx-auto px-6 lg:px-12 pt-10 pb-14 space-y-8">
                  <div className="text-center max-w-3xl mx-auto space-y-3">
                    <p
                      className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                      style={{ color: customThemeSpec.accentHex }}
                    >
                      {effectiveCustomConfig.segment}
                    </p>
                    <h1 className="font-luxury-serif text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-[1.06]">
                      {effectiveCustomConfig.headline}
                    </h1>
                    <p
                      className="text-sm sm:text-base leading-relaxed max-w-2xl mx-auto"
                      style={{ color: customThemeSpec.mutedHex }}
                    >
                      {effectiveCustomConfig.subheadline}
                    </p>
                  </div>

                  {/* Centered Live Sofia Interactive Stage */}
                  <div className="max-w-3xl mx-auto">
                    <InteractiveSofiaStage
                      templateId="custom"
                      config={effectiveSofiaConfig}
                      sentiment={sentiment}
                      walkTrigger={walkTrigger}
                      walkSide={walkSide}
                      walkStartMsRef={walkStartMsRef}
                      isWalking={isWalking}
                      onWalkComplete={handleWalkComplete}
                      handTrigger={handTrigger}
                      microTrigger={microTrigger}
                      cutCue={cutCue}
                      speechText={customSpeech}
                      speechLabel={activeProd ? activeProd.name : effectiveCustomConfig.brand}
                      strictContext={activeStrictContext}
                      isDark={isDarkCustom}
                      accentHex={customThemeSpec.accentHex}
                      accentInkHex={customThemeSpec.accentInkHex}
                      mouseTargetRef={mouseTargetRef}
                      liveBridge={liveBridge}
                      centerpieceMode
                      parallaxOffset={parallaxPointer}
                      onOpenSofiaConfig={handleOpenSofiaConfig}
                      landingProp={landingProp}
                      landingPropActionSeq={landingPropActionSeq}
                      onChangeLandingProp={handleSelectLandingProp}
                      onManipulateLandingProp={handleManipulateLandingProp}
                      customPropOptions={customPropOptions}
                      autoRingZoomEnabled={effectiveCustomConfig.autoRingZoom}
                    />
                  </div>
                </div>
              </section>

              {/* Interactive Product Manipulation Showcase */}
              <section
                id="custom-products"
                className="border-t py-14 sm:py-16"
                style={{ borderColor: customThemeSpec.borderHex }}
              >
                <div className="max-w-[1360px] mx-auto px-6 lg:px-12 space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-1.5">
                      <p
                        className="text-[11px] font-semibold uppercase tracking-[0.18em]"
                        style={{ color: customThemeSpec.accentHex }}
                      >
                        Demonstração Interativa na Mão da Sofia
                      </p>
                      <h2 className="font-luxury-serif text-3xl sm:text-4xl font-medium">
                        Clique em um produto para a Sofia manipular ao vivo
                      </h2>
                    </div>
                    {onRequestCreateLanding && (
                      <button
                        type="button"
                        onClick={() => onRequestCreateLanding()}
                        className="text-xs font-semibold hover:underline whitespace-nowrap cursor-pointer"
                        style={{ color: customThemeSpec.accentHex }}
                      >
                        Editar produtos na engrenagem →
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {effectiveCustomConfig.products.map((prod, idx) => {
                      const isSelected = customProductIdx === idx;
                      const propMeta = ALL_LANDING_PROP_OPTIONS.find((o) => o.id === prod.prop);
                      return (
                        <div
                          key={prod.id}
                          className="border p-6 flex flex-col justify-between gap-5 transition-colors"
                          style={{
                            backgroundColor: customThemeSpec.cardBgHex,
                            borderColor: isSelected
                              ? customThemeSpec.accentHex
                              : customThemeSpec.borderHex,
                          }}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span style={{ color: customThemeSpec.mutedHex }}>
                                0{idx + 1}. {propMeta ? propMeta.shortLabel : 'Apresentação'}
                              </span>
                              <span
                                className="font-semibold"
                                style={{ color: customThemeSpec.accentHex }}
                              >
                                {prod.price}
                              </span>
                            </div>
                            <h3 className="font-luxury-serif text-2xl font-medium">
                              {prod.name}
                            </h3>
                            <p
                              className="text-sm leading-relaxed"
                              style={{ color: customThemeSpec.mutedHex }}
                            >
                              {prod.description}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              handleSelectCustomProduct(idx);
                              scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="w-full py-2.5 px-4 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                            style={
                              isSelected
                                ? {
                                    backgroundColor: customThemeSpec.accentHex,
                                    color: customThemeSpec.accentInkHex,
                                  }
                                : {
                                    backgroundColor: 'transparent',
                                    color: customThemeSpec.inkHex,
                                    border: `1px solid ${customThemeSpec.borderHex}`,
                                  }
                            }
                          >
                            {isSelected
                              ? 'Sofia demonstrando agora'
                              : prod.prop === 'diamond-ring-hand'
                                ? 'Mostrar anel no dedo + zoom'
                                : 'Mostrar na mão da Sofia'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Validated Lead Capture Form */}
              <section
                id="custom-contact"
                className="border-t py-14 sm:py-16"
                style={{ borderColor: customThemeSpec.borderHex }}
              >
                <div className="max-w-3xl mx-auto px-6 lg:px-12 space-y-6">
                  <div className="space-y-2 text-center">
                    <p
                      className="text-[11px] font-semibold uppercase tracking-[0.18em]"
                      style={{ color: customThemeSpec.accentHex }}
                    >
                      {effectiveCustomConfig.brand}
                    </p>
                    <h2 className="font-luxury-serif text-3xl sm:text-4xl font-medium">
                      {effectiveCustomConfig.primaryCtaLabel}
                    </h2>
                    <p className="text-sm" style={{ color: customThemeSpec.mutedHex }}>
                      Deixe seu contato para receber proposta sob medida e continuidade com nossa equipe.
                    </p>
                  </div>

                  {leadSubmitted ? (
                    <div
                      className="border p-6 text-center space-y-2"
                      style={{
                        backgroundColor: customThemeSpec.cardBgHex,
                        borderColor: customThemeSpec.accentHex,
                      }}
                    >
                      <div className="inline-flex items-center gap-2 font-semibold text-sm">
                        <Check className="w-4 h-4" />
                        Solicitação recebida para {leadName}
                      </div>
                      <p className="text-xs" style={{ color: customThemeSpec.mutedHex }}>
                        A equipe de {effectiveCustomConfig.brand} retornará pelo contato {leadContact}.
                      </p>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleLeadSubmit}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-4 border p-6"
                      style={{
                        backgroundColor: customThemeSpec.cardBgHex,
                        borderColor: customThemeSpec.borderHex,
                      }}
                    >
                      <input
                        type="text"
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        placeholder="Seu nome completo"
                        className="px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none"
                        style={{
                          borderColor: customThemeSpec.borderHex,
                          color: customThemeSpec.inkHex,
                        }}
                      />
                      <input
                        type="text"
                        value={leadContact}
                        onChange={(e) => setLeadContact(e.target.value)}
                        placeholder="E-mail ou WhatsApp com DDD"
                        className="px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none"
                        style={{
                          borderColor: customThemeSpec.borderHex,
                          color: customThemeSpec.inkHex,
                        }}
                      />
                      <input
                        type="text"
                        value={leadNote}
                        onChange={(e) => setLeadNote(e.target.value)}
                        placeholder={`Interesse principal (${activeProd?.name ?? effectiveCustomConfig.brand})`}
                        className="sm:col-span-2 px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none"
                        style={{
                          borderColor: customThemeSpec.borderHex,
                          color: customThemeSpec.inkHex,
                        }}
                      />
                      {leadError && (
                        <p className="sm:col-span-2 text-xs text-red-500 font-medium">{leadError}</p>
                      )}
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="submit"
                          className="px-6 py-3 text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                          style={{
                            backgroundColor: customThemeSpec.accentHex,
                            color: customThemeSpec.accentInkHex,
                          }}
                        >
                          {effectiveCustomConfig.primaryCtaLabel}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </section>
            </div>
          );
        })()}

        {/* Shared High-Conversion CTA Showcase: Sofia & Suas Aplicações */}
        <SofiaApplicationsCtaSection
          isDark={activeTemplate.isDark}
          accentHex={activeTemplate.accentHex}
          accentInkHex={activeTemplate.isDark ? '#12100C' : '#FFFFFF'}
          onStartCreateLanding={(presetId) => {
            if (onRequestCreateLanding) {
              onRequestCreateLanding(presetId);
            } else {
              onClose();
            }
          }}
          onOpenExampleTemplate={(tplId) => handleSelectTemplate(tplId)}
          onTalkToSofia={
            liveBridge
              ? () => {
                  scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  liveBridge.onToggleLive(activeStrictContext.greetingPrompt);
                }
              : undefined
          }
        />
      </div>

      {/* Compact Studio Switcher Dock (outside landing page header to keep every LP Top Bar 100% pure) */}
      <div className="shrink-0 bg-zinc-950/95 border-t border-zinc-800 px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 z-50">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {SOFIA_LANDING_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleSelectTemplate(tpl.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeId === tpl.id
                  ? 'bg-white text-zinc-950'
                  : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              {tpl.brand}
            </button>
          ))}
          {(customLandingConfig || activeId === 'custom') && (
            <button
              type="button"
              onClick={() => handleSelectTemplate('custom')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeId === 'custom'
                  ? 'bg-amber-400 text-zinc-950'
                  : 'bg-zinc-900 border border-amber-400/50 text-amber-200 hover:bg-zinc-800'
              }`}
            >
              {effectiveCustomConfig.brand} (Minha LP)
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {appliedToast && (
            <span className="hidden md:inline text-xs text-emerald-400 font-medium">
              {appliedToast}
            </span>
          )}
          {onRequestCreateLanding && (
            <button
              type="button"
              onClick={() => onRequestCreateLanding()}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-500 hover:bg-emerald-400 text-zinc-950 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Criar Minha LP
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsSofiaConfigOpen((v) => !v)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isSofiaConfigOpen
                ? 'bg-amber-400 border-amber-300 text-zinc-950'
                : 'bg-zinc-900 border-amber-400/50 text-amber-200 hover:bg-zinc-800 hover:border-amber-300'
            }`}
          >
            <SlidersIcon className="w-3.5 h-3.5" />
            Configurar Sofia
          </button>
          <button
            type="button"
            onClick={() => setUseTemplateLook((v) => !v)}
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {useTemplateLook ? 'Usando look da LP' : 'Usando minha Sofia'}
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyStyleToSofia(activeTemplate.sofiaStylePatch, activeTemplate.brand);
              setAppliedToast(`Visual ${activeTemplate.brand} aplicado na Sofia`);
              window.setTimeout(() => setAppliedToast(''), 2600);
            }}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-cyan-500 hover:bg-cyan-400 text-zinc-950 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Aplicar Look na Sofia
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar prévia da landing page"
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-100 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Fechar
          </button>
        </div>
      </div>

      {/* Live Slide-Over Sofia Configurator Drawer (detailed facial, ear, eye, nose, mouth, hair, skin, style & object controls) */}
      {isSofiaConfigOpen && (
        <aside
          aria-label="Configurar Sofia ao vivo"
          className="fixed top-0 right-0 bottom-12 z-[80] w-full max-w-[390px] bg-zinc-950/96 border-l border-zinc-800 text-zinc-100 shadow-2xl flex flex-col overflow-hidden"
          style={{ backdropFilter: 'blur(14px)' }}
        >
          <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Configurar Sofia</h3>
              <p className="text-[11px] text-zinc-400">
                Rosto, proporções (Toon a Real), corpo, estampas e objetos ao vivo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsSofiaConfigOpen(false)}
              aria-label="Fechar configurações da Sofia"
              className="p-1.5 rounded-md bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 6 Clear Category Tabs (2 balanced rows of 3): Rosto, Nariz/Boca, Olhos, Pele/Cabelo, Corpo, Roupa */}
          <div className="px-4 py-2 border-b border-zinc-800 bg-zinc-900/70 grid grid-cols-3 gap-1.5 text-[11px]">
            {(
              [
                { id: 'face', label: 'Rosto' },
                { id: 'nose-mouth', label: 'Nariz/Boca' },
                { id: 'eyes', label: 'Olhos' },
                { id: 'hair-skin', label: 'Pele/Cabelo' },
                { id: 'body', label: 'Corpo' },
                { id: 'clothing', label: 'Roupa' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setConfigTab(tab.id);
                  if (tab.id === 'body') {
                    setCutCue((prev) => ({ id: (prev?.id ?? 0) + 1, targetCut: 'full' }));
                  }
                }}
                className={`py-1.5 px-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  configTab === tab.id
                    ? 'bg-amber-400 text-zinc-950 font-semibold'
                    : 'bg-zinc-900 text-zinc-300 hover:text-white border border-zinc-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-xs">
            {/* TAB 1: ROSTO & ORELHAS */}
            {configTab === 'face' && (
              <>
                <div className="space-y-2">
                  <span className="font-semibold text-zinc-200 block">Formato da Face</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'delicate-oval', label: 'Oval Delicado' },
                        { id: 'oval', label: 'Oval Clássico' },
                        { id: 'soft-v', label: 'V Suave' },
                        { id: 'heart', label: 'Coração' },
                        { id: 'diamond', label: 'Diamante' },
                        { id: 'round', label: 'Arredondado' },
                        { id: 'square', label: 'Quadrado' },
                        { id: 'pear', label: 'Pera' },
                      ] as Array<{ id: FaceShape; label: string }>
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ faceShape: item.id })}
                        className={`px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                          effectiveSofiaConfig.faceShape === item.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Facial Contour Sliders */}
                <div className="space-y-3 border-t border-zinc-800 pt-4">
                  <span className="font-semibold text-zinc-200 block">Escultura Facial</span>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Maçãs do Rosto</span>
                      <span>{Math.round((effectiveSofiaConfig.cheekboneFullness ?? 0) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-0.6}
                      max={1}
                      step={0.05}
                      value={effectiveSofiaConfig.cheekboneFullness ?? 0}
                      onChange={(e) =>
                        handleLiveConfigChange({ cheekboneFullness: parseFloat(e.target.value) })
                      }
                      aria-label="Maçãs do rosto"
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Proporção do Queixo</span>
                      <span>{Math.round((effectiveSofiaConfig.chinSize ?? 0) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-0.6}
                      max={0.9}
                      step={0.05}
                      value={effectiveSofiaConfig.chinSize ?? 0}
                      onChange={(e) =>
                        handleLiveConfigChange({ chinSize: parseFloat(e.target.value) })
                      }
                      aria-label="Proporção do queixo"
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Definição do Maxilar</span>
                      <span>{Math.round((effectiveSofiaConfig.jawDefinition ?? 0.2) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1.2}
                      step={0.05}
                      value={effectiveSofiaConfig.jawDefinition ?? 0.2}
                      onChange={(e) =>
                        handleLiveConfigChange({ jawDefinition: parseFloat(e.target.value) })
                      }
                      aria-label="Definição do maxilar"
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Ears Anatomy & Earrings */}
                <div className="space-y-3 border-t border-zinc-800 pt-4">
                  <span className="font-semibold text-zinc-200 block">Orelhas</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'natural', label: 'Natural' },
                        { id: 'round', label: 'Arredondada' },
                        { id: 'slightly-pointed', label: 'Leve Ponta' },
                        { id: 'pointed', label: 'Alongada' },
                      ] as Array<{ id: EarShape; label: string }>
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ earShape: item.id })}
                        className={`px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                          (effectiveSofiaConfig.earShape ?? 'natural') === item.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'small', label: 'Pequena' },
                        { id: 'medium', label: 'Média' },
                        { id: 'large', label: 'Grande' },
                      ] as Array<{ id: EarSize; label: string }>
                    ).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ earSize: sz.id })}
                        className={`px-2 py-1.5 rounded border text-center cursor-pointer ${
                          (effectiveSofiaConfig.earSize ?? 'medium') === sz.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Abertura da Orelha</span>
                      <span>{Math.round((effectiveSofiaConfig.earAngle ?? 0) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.1}
                      value={effectiveSofiaConfig.earAngle ?? 0}
                      onChange={(e) =>
                        handleLiveConfigChange({ earAngle: parseFloat(e.target.value) })
                      }
                      aria-label="Abertura da orelha"
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                  <span className="font-semibold text-zinc-200 block pt-1">Brincos</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Sem brinco' },
                        { id: 'pearl', label: 'Pérola' },
                        { id: 'stud-gold', label: 'Ponto Ouro' },
                        { id: 'stud-silver', label: 'Ponto Prata' },
                        { id: 'small-hoop', label: 'Argola Pequena' },
                        { id: 'large-hoop', label: 'Argola Grande' },
                        { id: 'drop-crystal', label: 'Gota Cristal' },
                        { id: 'ear-cuff', label: 'Ear Cuff' },
                      ] as Array<{ id: EarringStyle; label: string }>
                    ).map((ear) => (
                      <button
                        key={ear.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ earringStyle: ear.id })}
                        className={`px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                          (effectiveSofiaConfig.earringStyle ?? 'none') === ear.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {ear.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: TIPO DE NARIZ & TIPO DE BOCA */}
            {configTab === 'nose-mouth' && (
              <>
                <div className="space-y-2.5">
                  <span className="font-semibold text-zinc-200 block">Tipo de Nariz</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'delicate', label: 'Delicado' },
                        { id: 'button', label: 'Arrebitado' },
                        { id: 'upturned', label: 'Levemente Arrebitado' },
                        { id: 'straight', label: 'Reto Clássico' },
                        { id: 'greek', label: 'Grego' },
                        { id: 'italian', label: 'Italiano' },
                        { id: 'latin', label: 'Latino' },
                        { id: 'defined', label: 'Marcado' },
                        { id: 'wide', label: 'Largo Suave' },
                        { id: 'aquiline', label: 'Aquilino' },
                      ] as Array<{ id: NoseShape; label: string }>
                    ).map((nose) => (
                      <button
                        key={nose.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ noseShape: nose.id })}
                        className={`px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                          (effectiveSofiaConfig.noseShape ?? 'delicate') === nose.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {nose.label}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Largura das Narinas</span>
                      <span>{Math.round((effectiveSofiaConfig.nostrilWidth ?? 0) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-0.6}
                      max={0.8}
                      step={0.05}
                      value={effectiveSofiaConfig.nostrilWidth ?? 0}
                      onChange={(e) =>
                        handleLiveConfigChange({ nostrilWidth: parseFloat(e.target.value) })
                      }
                      aria-label="Largura das narinas"
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Mouth & Lips */}
                <div className="space-y-2.5 border-t border-zinc-800 pt-4">
                  <span className="font-semibold text-zinc-200 block">Tipo de Boca & Lábios</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'smile', label: 'Sorriso' },
                        { id: 'cupid', label: 'Cupido' },
                        { id: 'full', label: 'Carnuda' },
                        { id: 'heart', label: 'Coração' },
                        { id: 'soft-pout', label: 'Volumosa' },
                        { id: 'wide-smile', label: 'Ampla' },
                        { id: 'neutral', label: 'Neutra' },
                        { id: 'petite', label: 'Delicada' },
                        { id: 'thin', label: 'Fina' },
                      ] as Array<{ id: MouthShape; label: string }>
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ mouthShape: m.id })}
                        className={`px-2 py-1.5 rounded border text-center cursor-pointer ${
                          effectiveSofiaConfig.mouthShape === m.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    {['#D48682', '#C56B6E', '#B44B56', '#8E2D3B', '#B87463', '#D99B8C', '#9E4747'].map(
                      (hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Cor dos lábios ${hex}`}
                          onClick={() => handleLiveConfigChange({ lipColor: hex })}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            effectiveSofiaConfig.lipColor === hex
                              ? 'border-amber-400 scale-110'
                              : 'border-zinc-700'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      )
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>Volume Labial</span>
                        <span>{Math.round((effectiveSofiaConfig.lipFullness ?? 0) * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={-0.5}
                        max={0.8}
                        step={0.05}
                        value={effectiveSofiaConfig.lipFullness ?? 0}
                        onChange={(e) =>
                          handleLiveConfigChange({ lipFullness: parseFloat(e.target.value) })
                        }
                        aria-label="Volume labial"
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>Largura Boca</span>
                        <span>{Math.round((effectiveSofiaConfig.mouthSize ?? 0) * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={-0.5}
                        max={0.6}
                        step={0.05}
                        value={effectiveSofiaConfig.mouthSize ?? 0}
                        onChange={(e) =>
                          handleLiveConfigChange({ mouthSize: parseFloat(e.target.value) })
                        }
                        aria-label="Largura da boca"
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TAB 3: OLHOS, CÍLIOS & SOBRANCELHAS */}
            {configTab === 'eyes' && (
              <>
                <div className="space-y-2.5">
                  <span className="font-semibold text-zinc-200 block">Formato dos Olhos</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'almond', label: 'Amendoado' },
                        { id: 'round', label: 'Redondo' },
                        { id: 'cat', label: 'Gatinho' },
                        { id: 'wide', label: 'Grande' },
                        { id: 'narrow', label: 'Estreito' },
                        { id: 'hooded', label: 'Encapuzado' },
                      ] as Array<{ id: EyeShape; label: string }>
                    ).map((eye) => (
                      <button
                        key={eye.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ eyeShape: eye.id })}
                        className={`px-2 py-1.5 rounded border text-center cursor-pointer ${
                          effectiveSofiaConfig.eyeShape === eye.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {eye.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    {['#4A3525', '#7B542E', '#2D6A4F', '#3A6EA5', '#6B7280', '#1F2937', '#8C6239'].map(
                      (hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Cor dos olhos ${hex}`}
                          onClick={() => handleLiveConfigChange({ irisColor: hex })}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            effectiveSofiaConfig.irisColor === hex
                              ? 'border-amber-400 scale-110'
                              : 'border-zinc-700'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      )
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Separação dos Olhos</span>
                      <span>{Math.round((effectiveSofiaConfig.eyeSpacing ?? 0) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-0.8}
                      max={0.8}
                      step={0.1}
                      value={effectiveSofiaConfig.eyeSpacing ?? 0}
                      onChange={(e) =>
                        handleLiveConfigChange({ eyeSpacing: parseFloat(e.target.value) })
                      }
                      aria-label="Separação dos olhos"
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {(
                      [
                        { id: 'none', label: 'Sem' },
                        { id: 'natural', label: 'Natural' },
                        { id: 'long', label: 'Longos' },
                        { id: 'voluminous', label: 'Volume' },
                      ] as Array<{ id: EyelashStyle; label: string }>
                    ).map((lash) => (
                      <button
                        key={lash.id}
                        type="button"
                        onClick={() =>
                          handleLiveConfigChange({
                            eyelashStyle: lash.id,
                            hasEyelashes: lash.id !== 'none',
                          })
                        }
                        className={`px-1.5 py-1 rounded border text-center cursor-pointer ${
                          (effectiveSofiaConfig.eyelashStyle ?? 'natural') === lash.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {lash.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Eyebrows */}
                <div className="space-y-2 border-t border-zinc-800 pt-4">
                  <span className="font-semibold text-zinc-200 block">Sobrancelhas</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'arched', label: 'Arqueada' },
                        { id: 'soft-angled', label: 'Angulada' },
                        { id: 'straight', label: 'Reta' },
                        { id: 'rounded', label: 'Suave' },
                        { id: 'thick', label: 'Cheia' },
                        { id: 'thin', label: 'Fina' },
                      ] as Array<{ id: EyebrowShape; label: string }>
                    ).map((brow) => (
                      <button
                        key={brow.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ eyebrowShape: brow.id })}
                        className={`px-2 py-1.5 rounded border text-center cursor-pointer ${
                          effectiveSofiaConfig.eyebrowShape === brow.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {brow.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* TAB 4: CABELO, PELE & LUZ */}
            {configTab === 'hair-skin' && (
              <>
                <div className="space-y-2">
                  <span className="font-semibold text-zinc-200 block">Cabelo</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'curtain-bangs', label: 'Franja Cortina' },
                        { id: 'long-straight', label: 'Longo Liso' },
                        { id: 'wavy-loose', label: 'Ondulado Solto' },
                        { id: 'wavy-full', label: 'Ondulado Cheio' },
                        { id: 'layered-wisps', label: 'Camadas Leves' },
                        { id: 'side-part', label: 'Lateral Natural' },
                        { id: 'side-swept', label: 'Lateral Jogado' },
                        { id: 'half-up', label: 'Meio Preso' },
                        { id: 'bob', label: 'Chanel Bob' },
                        { id: 'ponytail', label: 'Rabo de Cavalo' },
                        { id: 'bun', label: 'Coque Elegante' },
                        { id: 'curly', label: 'Cacheado' },
                      ] as Array<{ id: HairStyle; label: string }>
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ hairStyle: item.id })}
                        className={`px-2.5 py-1.5 rounded border text-left transition-colors cursor-pointer ${
                          effectiveSofiaConfig.hairStyle === item.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    {['#1A1412', '#3B261C', '#6B4226', '#A77847', '#D6B17B', '#7C2B1E', '#E4E2DE'].map(
                      (hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Cor de cabelo ${hex}`}
                          onClick={() => handleLiveConfigChange({ hairColor: hex })}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            effectiveSofiaConfig.hairColor === hex
                              ? 'border-amber-400 scale-110'
                              : 'border-zinc-700'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      )
                    )}
                  </div>
                </div>

                {/* Skin & Texture */}
                <div className="space-y-2.5 border-t border-zinc-800 pt-4">
                  <span className="font-semibold text-zinc-200 block">Pele, Textura & Sinais</span>
                  <div className="flex items-center gap-2">
                    {['#FCE3D2', '#F4D1B8', '#E4B898', '#C9936D', '#9B6847', '#6C432C'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Tom de pele ${hex}`}
                        onClick={() => handleLiveConfigChange({ skinColor: hex })}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          effectiveSofiaConfig.skinColor === hex
                            ? 'border-amber-400 scale-110'
                            : 'border-zinc-700'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'natural', label: 'Natural' },
                        { id: 'dewy', label: 'Glow' },
                        { id: 'matte', label: 'Matte' },
                        { id: 'textured', label: 'Poros Finos' },
                        { id: 'smooth', label: 'Suave' },
                        { id: 'freckles', label: 'Sardas' },
                      ] as Array<{ id: SkinTexture; label: string }>
                    ).map((tex) => (
                      <button
                        key={tex.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ skinTexture: tex.id })}
                        className={`px-2 py-1.5 rounded border text-center cursor-pointer ${
                          (effectiveSofiaConfig.skinTexture ?? 'natural') === tex.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {tex.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {(
                      [
                        { id: 'none', label: 'Sem sinal' },
                        { id: 'madonna-right', label: 'Pinta lábio' },
                        { id: 'under-eye', label: 'Pinta olho' },
                        { id: 'dimples', label: 'Covinhas' },
                        { id: 'chin-cheek', label: 'Queixo' },
                        { id: 'scattered', label: 'Naturais' },
                      ] as Array<{ id: BeautyMarkStyle; label: string }>
                    ).map((bm) => (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ beautyMarks: bm.id })}
                        className={`px-2 py-1 rounded border text-center cursor-pointer ${
                          (effectiveSofiaConfig.beautyMarks ?? 'none') === bm.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {bm.label}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span>Direção da Luz</span>
                      <span>Intensidade {Math.round((effectiveSofiaConfig.lightIntensity ?? 1) * 100)}%</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'left', label: 'Esq.' },
                          { id: 'right', label: 'Dir.' },
                          { id: 'top', label: 'Topo' },
                          { id: 'bottom', label: 'Base' },
                        ] as Array<{ id: LightDirection; label: string }>
                      ).map((dir) => (
                        <button
                          key={dir.id}
                          type="button"
                          onClick={() => handleLiveConfigChange({ lightDirection: dir.id })}
                          className={`px-2 py-1 rounded border text-center cursor-pointer ${
                            (effectiveSofiaConfig.lightDirection ?? 'left') === dir.id
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {dir.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.4}
                      step={0.05}
                      value={effectiveSofiaConfig.lightIntensity ?? 1}
                      onChange={(e) =>
                        handleLiveConfigChange({ lightIntensity: parseFloat(e.target.value) })
                      }
                      aria-label="Intensidade da luz"
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>
              </>
            )}

            {/* TAB 5: CORPO & PROPORÇÕES (DE TOON A REAL) */}
            {configTab === 'body' && (() => {
              const realismPct = Math.round(headScaleToRealism(effectiveSofiaConfig.headScale) * 100);
              const effHeight =
                effectiveSofiaConfig.avatarHeight ?? getDefaultAvatarHeight(effectiveSofiaConfig.gender);
              const effBust = effectiveSofiaConfig.bustSize ?? (effectiveSofiaConfig.gender === 'male' ? 0.1 : 0.35);
              const effBustSep = effectiveSofiaConfig.bustSeparation ?? 0.25;
              const effShoulder = effectiveSofiaConfig.shoulderWidth ?? 0;
              const effArmMusc = effectiveSofiaConfig.armMuscularity ?? 0;
              const ratioTag =
                realismPct >= 90
                  ? 'Real Humana · 1:7,5'
                  : realismPct >= 60
                    ? 'Editorial · 1:6,7'
                    : realismPct >= 25
                      ? 'Semi-Real · 1:5,8'
                      : 'Toon Estilizado · 1:5,0';
              return (
                <>
                  {/* Toon -> Real Proportion Control */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-zinc-200">Proporção: Toon → Real</span>
                      <span className="text-[11px] font-medium text-amber-300 whitespace-nowrap">
                        {realismPct}% · {ratioTag}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={realismPct}
                      onChange={(e) => {
                        const pct = parseFloat(e.target.value);
                        handleLiveConfigChange({ headScale: realismToHeadScale(pct / 100) });
                      }}
                      aria-label="Proporção do corpo de Toon para Real"
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-zinc-500">
                      <span>Toon Estilizado</span>
                      <span>Semi-Real</span>
                      <span>Real Humana</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                      {[
                        { label: 'Toon', pct: 0 },
                        { label: 'Semi-Real', pct: 35 },
                        { label: 'Editorial', pct: 70 },
                        { label: 'Real', pct: 100 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            handleLiveConfigChange({ headScale: realismToHeadScale(preset.pct / 100) });
                            setCutCue((prev) => ({ id: (prev?.id ?? 0) + 1, targetCut: 'full' }));
                          }}
                          className={`px-1.5 py-1.5 rounded border text-center cursor-pointer whitespace-nowrap ${
                            Math.abs(realismPct - preset.pct) <= 8
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Body Format / Silhouette */}
                  <div className="space-y-2 border-t border-zinc-800 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-zinc-200">Formato de Corpo</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCutCue((prev) => ({ id: (prev?.id ?? 0) + 1, targetCut: 'full' }))
                        }
                        className="text-[10.5px] text-amber-300 hover:text-amber-200 font-medium cursor-pointer whitespace-nowrap"
                      >
                        Ver Corpo Inteiro
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'sculptural', label: 'Escultural' },
                          { id: 'curvy', label: 'Curvilíneo' },
                          { id: 'slim', label: 'Esbelto / Slim' },
                          { id: 'athletic', label: 'Atlético' },
                          { id: 'balanced', label: 'Equilibrado' },
                          { id: 'muscular', label: 'Musculoso' },
                          { id: 'broad', label: 'Ombros Largos' },
                        ] as Array<{ id: BodyType; label: string }>
                      ).map((bt) => (
                        <button
                          key={bt.id}
                          type="button"
                          onClick={() => handleLiveConfigChange({ bodyType: bt.id })}
                          className={`px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                            (effectiveSofiaConfig.bodyType ?? 'sculptural') === bt.id
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {bt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Height & Anatomical Proportions */}
                  <div className="space-y-3 border-t border-zinc-800 pt-4">
                    <span className="font-semibold text-zinc-200 block">Estatura & Medidas</span>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>Altura / Estatura</span>
                        <span className="text-zinc-200 font-medium">{formatAvatarHeightMeters(effHeight)}</span>
                      </div>
                      <input
                        type="range"
                        min={0.86}
                        max={1.14}
                        step={0.01}
                        value={effHeight}
                        onChange={(e) =>
                          handleLiveConfigChange({ avatarHeight: parseFloat(e.target.value) })
                        }
                        aria-label="Altura da Sofia"
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { label: '1,55m', val: 0.89 },
                          { label: '1,65m', val: 0.95 },
                          { label: '1,76m', val: 1.02 },
                          { label: '1,90m', val: 1.1 },
                        ].map((h) => (
                          <button
                            key={h.label}
                            type="button"
                            onClick={() => handleLiveConfigChange({ avatarHeight: h.val })}
                            className={`py-1 rounded border text-center cursor-pointer ${
                              Math.abs(effHeight - h.val) < 0.025
                                ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                            }`}
                          >
                            {h.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>Largura dos Ombros</span>
                        <span>{Math.round(effShoulder * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={-0.4}
                        max={1.0}
                        step={0.05}
                        value={effShoulder}
                        onChange={(e) =>
                          handleLiveConfigChange({ shoulderWidth: parseFloat(e.target.value) })
                        }
                        aria-label="Largura dos ombros"
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>{effectiveSofiaConfig.gender === 'male' ? 'Peitoral' : 'Volume do Busto'}</span>
                        <span>{Math.round(((effBust + 0.5) / 1.5) * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={-0.5}
                        max={1.0}
                        step={0.05}
                        value={effBust}
                        onChange={(e) =>
                          handleLiveConfigChange({ bustSize: parseFloat(e.target.value) })
                        }
                        aria-label="Volume do busto"
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    {effectiveSofiaConfig.gender !== 'male' && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-zinc-400">
                          <span>Separação do Busto</span>
                          <span>
                            {effBustSep < 0.05 ? 'Juntos' : effBustSep < 0.45 ? 'Natural' : 'Separados'}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-0.3}
                          max={1.0}
                          step={0.05}
                          value={effBustSep}
                          onChange={(e) =>
                            handleLiveConfigChange({ bustSeparation: parseFloat(e.target.value) })
                          }
                          aria-label="Separação do busto"
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>Definição dos Braços</span>
                        <span>{Math.round((effArmMusc / 1.4) * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1.4}
                        step={0.05}
                        value={effArmMusc}
                        onChange={(e) =>
                          handleLiveConfigChange({ armMuscularity: parseFloat(e.target.value) })
                        }
                        aria-label="Definição dos braços"
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Body Pose */}
                  <div className="space-y-2 border-t border-zinc-800 pt-4">
                    <span className="font-semibold text-zinc-200 block">Postura Corporal</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'relaxed', label: 'Natural' },
                          { id: 'contrapposto', label: 'Editorial' },
                          { id: 'hand-on-hip', label: 'Mão na Cintura' },
                          { id: 'both-hands-hips', label: 'Mãos na Cintura' },
                          { id: 'hands-clasped', label: 'Mãos Unidas' },
                          { id: 'crossed-arms', label: 'Braços Cruzados' },
                          { id: 'three-quarter-left', label: '3/4 Esquerda' },
                          { id: 'three-quarter-right', label: '3/4 Direita' },
                        ] as Array<{ id: BodyPose; label: string }>
                      ).map((pose) => (
                        <button
                          key={pose.id}
                          type="button"
                          onClick={() => handleLiveConfigChange({ bodyPose: pose.id })}
                          className={`px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                            (effectiveSofiaConfig.bodyPose ?? 'relaxed') === pose.id
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {pose.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}

            {/* TAB 6: TIPO DE ROUPA, ESTAMPAS, OBJETOS DESTA PÁGINA & VOZ */}
            {configTab === 'clothing' && (
              <>
                <div className="space-y-2.5">
                  <span className="font-semibold text-zinc-200 block">Tipo de Roupa</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'off-shoulder', label: 'Ombro a Ombro' },
                        { id: 'blazer', label: 'Blazer Alfaiataria' },
                        { id: 'turtleneck', label: 'Gola Alta' },
                        { id: 'vneck', label: 'Decote V' },
                        { id: 'sweetheart-top', label: 'Decote Coração' },
                        { id: 'plunge-blouse', label: 'Blusa Fluida' },
                        { id: 'tank-top', label: 'Regata Minimal' },
                        { id: 'dress-shirt', label: 'Camisa Social' },
                        { id: 'polo', label: 'Polo Clássica' },
                        { id: 'tshirt', label: 'Camiseta' },
                        { id: 'cardigan', label: 'Cardigã' },
                        { id: 'floral-dress', label: 'Vestido Boutique' },
                      ] as Array<{ id: ClothingStyle; label: string }>
                    ).map((cl) => (
                      <button
                        key={cl.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ clothingStyle: cl.id })}
                        className={`px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                          effectiveSofiaConfig.clothingStyle === cl.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {cl.label}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-medium text-zinc-400 block">Cor Principal</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {['#17151C', '#EAE4D8', '#C8B49A', '#253240', '#1F4E3D', '#7A2E2E', '#B48853', '#3F3F46'].map(
                        (hex) => (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Cor da roupa ${hex}`}
                            onClick={() => handleLiveConfigChange({ shirtColor: hex })}
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                              effectiveSofiaConfig.shirtColor === hex
                                ? 'border-amber-400 scale-110'
                                : 'border-zinc-700'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        )
                      )}
                    </div>
                  </div>

                  {/* Clothing Patterns (22 editorial & classic patterns) */}
                  <div className="space-y-2 border-t border-zinc-800 pt-3">
                    <span className="font-semibold text-zinc-200 block">Estampa da Roupa</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'solid', label: 'Liso' },
                          { id: 'houndstooth', label: 'Pied-de-Poule' },
                          { id: 'tweed', label: 'Tweed Couture' },
                          { id: 'herringbone', label: 'Espinha de Peixe' },
                          { id: 'chevron', label: 'Chevron' },
                          { id: 'argyle', label: 'Argyle' },
                          { id: 'art-deco', label: 'Art Déco' },
                          { id: 'marble', label: 'Mármore' },
                          { id: 'terrazzo', label: 'Terrazzo' },
                          { id: 'botanical-leaves', label: 'Folhagem' },
                          { id: 'floral', label: 'Floral' },
                          { id: 'floral-dark', label: 'Floral Dark' },
                          { id: 'leopard', label: 'Onça' },
                          { id: 'zebra', label: 'Zebra' },
                          { id: 'stars', label: 'Constelação' },
                          { id: 'lace-goth', label: 'Renda Dark' },
                          { id: 'punk-tartan', label: 'Tartan Punk' },
                          { id: 'stripes-h', label: 'Listras Horiz.' },
                          { id: 'stripes-v', label: 'Listras Vert.' },
                          { id: 'plaid', label: 'Xadrez' },
                          { id: 'dots', label: 'Poá' },
                          { id: 'knit', label: 'Tricô' },
                        ] as Array<{ id: ClothingPattern; label: string }>
                      ).map((pat) => (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => handleLiveConfigChange({ clothingPattern: pat.id })}
                          className={`px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                            (effectiveSofiaConfig.clothingPattern ?? 'solid') === pat.id
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {pat.label}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-medium text-zinc-400 block">
                        Cor Secundária da Estampa
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          '#F6F2EA',
                          '#D9B77A',
                          '#C97B63',
                          '#E8A0B2',
                          '#6AA38B',
                          '#6892C4',
                          '#7A2E2E',
                          '#141318',
                        ].map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Cor secundária da estampa ${hex}`}
                            onClick={() => handleLiveConfigChange({ shirtSecondaryColor: hex })}
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                              (effectiveSofiaConfig.shirtSecondaryColor ?? '') === hex
                                ? 'border-amber-400 scale-110'
                                : 'border-zinc-700'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <span className="font-semibold text-zinc-200 block pt-2 border-t border-zinc-800">
                    Colar & Acessório
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Sem colar' },
                        { id: 'necklace-gold', label: 'Colar Ouro' },
                        { id: 'necklace-silver', label: 'Colar Prata' },
                        { id: 'necklace-pearl', label: 'Pérolas' },
                        { id: 'choker', label: 'Choker' },
                        { id: 'scarf', label: 'Lenço' },
                      ] as Array<{ id: ClothingAccessory; label: string }>
                    ).map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => handleLiveConfigChange({ clothingAccessory: acc.id })}
                        className={`px-2 py-1 rounded border text-center cursor-pointer ${
                          (effectiveSofiaConfig.clothingAccessory ?? 'none') === acc.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Landing-page-scoped Interactive Objects */}
                <div className="space-y-2.5 border-t border-zinc-800 pt-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-200">
                      Objetos · {activeTemplate.brand}
                    </span>
                    {landingProp !== 'none' && (
                      <button
                        type="button"
                        onClick={handleManipulateLandingProp}
                        className="px-2 py-0.5 rounded bg-amber-400 text-zinc-950 font-semibold text-[11px] cursor-pointer hover:bg-amber-300"
                      >
                        {landingProp === 'diamond-ring-hand' ? 'Brilho / Girar' : 'Mostrar / Girar'}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(activeId === 'custom'
                      ? customPropOptions
                      : LANDING_PROPS_BY_TEMPLATE[activeId] ?? LANDING_PROPS_BY_TEMPLATE.lumiere
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectLandingProp(item.id)}
                        className={`px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                          landingProp === item.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Voice */}
                <div className="space-y-2 border-t border-zinc-800 pt-4">
                  <span className="font-semibold text-zinc-200 block">Voz da Sofia</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'] as Voice[]).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => handleLiveConfigChange({ voice: v })}
                        className={`px-2 py-1.5 rounded border text-center cursor-pointer ${
                          effectiveSofiaConfig.voice === v
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="px-5 py-3 border-t border-zinc-800 bg-zinc-900/90 space-y-2">
            <button
              type="button"
              onClick={() => {
                setIsSofiaConfigOpen(false);
                onClose();
              }}
              className="w-full px-4 py-2.5 rounded-md bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
            >
              Abrir Painel Completo da Engrenagem
            </button>
          </div>
        </aside>
      )}
    </div>
  );
};

export default SofiaLandingShowcase;
