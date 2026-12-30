import type {
  FitnessLevel,
  SportsExerciseId,
  SportsGoal,
  SportsTrainerConfig,
} from '../types.ts';

export interface SportsExerciseDef {
  id: SportsExerciseId;
  name: string;
  shortName: string;
  category: 'aquecimento' | 'forca' | 'cardio' | 'mobilidade' | 'luta';
  categoryLabel: string;
  muscleGroup: string;
  shortCue: string;
  postureTips: string[];
  minLevel: FitnessLevel;
  cycleSec: number;
  repsByLevel: Record<FitnessLevel, string>;
  restByLevel: Record<FitnessLevel, string>;
  progressionNote: Record<FitnessLevel, string>;
  usesDumbbells?: boolean;
  weightScale?: number;
}

export const FITNESS_LEVEL_OPTIONS: Array<{
  id: FitnessLevel;
  label: string;
  badge: string;
  description: string;
  weeklyFreq: string;
  defaultTempo: number;
}> = [
  {
    id: 'iniciante',
    label: 'Iniciante',
    badge: 'Base & Técnica',
    description: 'Foco em postura segura, amplitude controlada, pausas maiores e adaptação articular.',
    weeklyFreq: '3× por semana · 20–25 min',
    defaultTempo: 0.85,
  },
  {
    id: 'intermediario',
    label: 'Intermediário',
    badge: 'Evolução & Ritmo',
    description: 'Volume moderado, pausas ativas mais curtas e combinação de força com cardio.',
    weeklyFreq: '4× por semana · 30–35 min',
    defaultTempo: 1.0,
  },
  {
    id: 'avancado',
    label: 'Avançado',
    badge: 'Alta Intensidade',
    description: 'Mais séries, cadência firme, picos isométricos e intervalos curtos de recuperação.',
    weeklyFreq: '5× por semana · 40–50 min',
    defaultTempo: 1.18,
  },
];

export const SPORTS_GOAL_OPTIONS: Array<{
  id: SportsGoal;
  label: string;
  description: string;
}> = [
  { id: 'condicionamento', label: 'Condicionamento', description: 'Fôlego, resistência e disposição geral' },
  { id: 'forca', label: 'Força & Tônus', description: 'Hipertrofia leve e firmeza muscular' },
  { id: 'emagrecimento', label: 'Gasto Calórico', description: 'Circuito dinâmico com pausas curtas' },
  { id: 'mobilidade', label: 'Mobilidade & Postura', description: 'Alívio de tensão e amplitude articular' },
];

export const SPORTS_EXERCISE_REPERTOIRE: SportsExerciseDef[] = [
  {
    id: 'shoulder-rolls',
    name: 'Rotação de Ombros',
    shortName: 'Aquec. Ombros',
    category: 'aquecimento',
    categoryLabel: 'Aquecimento',
    muscleGroup: 'Ombros e trapézio',
    shortCue: 'Círculos lentos para trás abrindo o peito',
    postureTips: [
      'Mantenha o pescoço longo e o abdômen levemente ativo.',
      'Solte o ar ao descer os ombros para longe das orelhas.',
      'Faça metade das voltas para trás e metade para frente.',
    ],
    minLevel: 'iniciante',
    cycleSec: 3.6,
    repsByLevel: {
      iniciante: '2× 10 voltas lentas',
      intermediario: '2× 14 voltas fluidas',
      avancado: '3× 16 voltas amplas',
    },
    restByLevel: { iniciante: '30s', intermediario: '20s', avancado: '15s' },
    progressionNote: {
      iniciante: 'Amplitude confortável sem forçar o trapézio.',
      intermediario: 'Aumente o arco escapular e estabilize a lombar.',
      avancado: 'Combine com respiração costal profunda e postura ativa.',
    },
  },
  {
    id: 'squat',
    name: 'Agachamento Livre',
    shortName: 'Agachamento',
    category: 'forca',
    categoryLabel: 'Força',
    muscleGroup: 'Quadríceps, glúteos e core',
    shortCue: 'Quadril para trás, joelhos alinhados e peito alto',
    postureTips: [
      'Pés na largura dos ombros com pontas levemente abertas.',
      'Desça controlando como se fosse sentar em uma cadeira invisível.',
      'Empurre o chão com o pé inteiro e expire na subida.',
    ],
    minLevel: 'iniciante',
    cycleSec: 3.1,
    repsByLevel: {
      iniciante: '3× 10 reps (amplitude média)',
      intermediario: '4× 14 reps (paralelo ao solo)',
      avancado: '4× 18 reps + 3s isometria embaixo',
    },
    restByLevel: { iniciante: '60s', intermediario: '45s', avancado: '30s' },
    progressionNote: {
      iniciante: 'Pode usar uma cadeira atrás como referência segura.',
      intermediario: 'Desça até as coxas ficarem paralelas ao chão.',
      avancado: 'Segure 3 segundos na base antes de subir explosivo.',
    },
  },
  {
    id: 'dumbbell-squat',
    name: 'Agachamento com Halteres',
    shortName: 'Agach. c/ Peso',
    category: 'forca',
    categoryLabel: 'Força · Halteres',
    muscleGroup: 'Quadríceps, glúteos, ombros e core',
    shortCue: 'Halteres firmes junto aos ombros, desça reto com o peito aberto',
    postureTips: [
      'Segure os halteres apoiados próximos aos ombros sem deixar os cotovelos caírem.',
      'Mantenha a coluna neutra e o olhar fixo à frente durante toda a descida.',
      'Empurre o chão firme com os calcanhares para subir mantendo a carga estável.',
    ],
    minLevel: 'intermediario',
    cycleSec: 3.2,
    repsByLevel: {
      iniciante: '3× 8 reps (carga leve)',
      intermediario: '4× 12 reps (carga moderada)',
      avancado: '4× 15 reps (descida lenta 3s)',
    },
    restByLevel: { iniciante: '60s', intermediario: '45s', avancado: '35s' },
    progressionNote: {
      iniciante: 'Comece com pesos leves priorizando coluna reta.',
      intermediario: 'Aumente a carga gradualmente mantendo amplitude total.',
      avancado: 'Segure 2s na base antes de subir com potência.',
    },
    usesDumbbells: true,
  },
  {
    id: 'lunge',
    name: 'Afundo / Avanço Alternado',
    shortName: 'Afundo',
    category: 'forca',
    categoryLabel: 'Força',
    muscleGroup: 'Glúteos, posterior e equilíbrio',
    shortCue: 'Base firme, tronco reto e descida vertical',
    postureTips: [
      'Mantenha os pés alinhados na largura do quadril para mais equilíbrio.',
      'Desça o joelho de trás em direção ao solo sem projetar o tronco à frente.',
      'Suba empurrando firme pelo calcanhar da perna da frente.',
    ],
    minLevel: 'intermediario',
    cycleSec: 3.4,
    repsByLevel: {
      iniciante: '2× 8 cada perna (curto)',
      intermediario: '3× 10 cada perna',
      avancado: '4× 14 cada perna (tempo 3-1-1)',
    },
    restByLevel: { iniciante: '60s', intermediario: '45s', avancado: '30s' },
    progressionNote: {
      iniciante: 'Use apoio leve na parede ou cadeira se precisar.',
      intermediario: 'Busque 90° nos dois joelhos na parte baixa.',
      avancado: 'Aumente a cadência excêntrica (descida de 3 segundos).',
    },
  },
  {
    id: 'overhead-press',
    name: 'Desenvolvimento de Ombros',
    shortName: 'Desenv. Ombros',
    category: 'forca',
    categoryLabel: 'Força',
    muscleGroup: 'Deltoides, tríceps e core',
    shortCue: 'Cotovelos à frente do tronco, empurre acima da cabeça',
    postureTips: [
      'Contraia glúteos e abdômen para não arquear a lombar.',
      'Suba as mãos quase em linha reta sem encostar com impacto no topo.',
      'Desça devagar até a altura do queixo ou orelhas.',
    ],
    minLevel: 'iniciante',
    cycleSec: 2.7,
    repsByLevel: {
      iniciante: '3× 10 reps (peso leve/sem carga)',
      intermediario: '4× 12 reps (carga moderada)',
      avancado: '4× 15 reps (sem travar cotovelo)',
    },
    restByLevel: { iniciante: '60s', intermediario: '45s', avancado: '35s' },
    progressionNote: {
      iniciante: 'Execute só com o peso dos braços ou garrafas de 500ml.',
      intermediario: 'Mantenha tensão contínua durante toda a série.',
      avancado: 'Adicione pausa de 1s na altura da testa antes de estender.',
    },
    usesDumbbells: true,
  },
  {
    id: 'lateral-raise',
    name: 'Elevação Lateral',
    shortName: 'Elev. Lateral',
    category: 'forca',
    categoryLabel: 'Força',
    muscleGroup: 'Deltoide lateral e estabilidade escapular',
    shortCue: 'Suba até a linha dos ombros com cotovelos suaves',
    postureTips: [
      'Não balance o tronco para jogar os braços para cima.',
      'Imagine despejar um copo bem de leve no topo da subida.',
      'Freie a descida — ela vale tanto quanto a subida.',
    ],
    minLevel: 'iniciante',
    cycleSec: 2.9,
    repsByLevel: {
      iniciante: '3× 10 reps (descida lenta)',
      intermediario: '3× 14 reps (controle total)',
      avancado: '4× 16 reps + 10s hold no topo',
    },
    restByLevel: { iniciante: '50s', intermediario: '40s', avancado: '30s' },
    progressionNote: {
      iniciante: 'Sem carga ou carga bem leve focando na postura.',
      intermediario: 'Segure 1 segundo paralelo ao chão em cada repetição.',
      avancado: 'Finalize a última série com isometria de 10 segundos.',
    },
    usesDumbbells: true,
  },
  {
    id: 'front-raise',
    name: 'Elevação Frontal com Halteres',
    shortName: 'Elev. Frontal',
    category: 'forca',
    categoryLabel: 'Força · Halteres',
    muscleGroup: 'Deltoide anterior, peitoral superior e core',
    shortCue: 'Suba um halter à frente até a altura dos ombros, alterne com controle',
    postureTips: [
      'Mantenha o abdômen travado para não jogar a lombar para trás.',
      'Suba o braço reto à frente com cotovelo levemente destravado.',
      'Desça devagar controlando o peso sem deixar cair.',
    ],
    minLevel: 'iniciante',
    cycleSec: 2.8,
    repsByLevel: {
      iniciante: '3× 10 cada braço (peso leve)',
      intermediario: '3× 12 cada braço (carga moderada)',
      avancado: '4× 14 cada braço (sem embalo)',
    },
    restByLevel: { iniciante: '50s', intermediario: '40s', avancado: '30s' },
    progressionNote: {
      iniciante: 'Faça alternado com carga leve para estabilizar o tronco.',
      intermediario: 'Pause 1s na linha dos ombros em cada subida.',
      avancado: 'Reduza a velocidade da descida para 3 segundos.',
    },
    usesDumbbells: true,
  },
  {
    id: 'bicep-curl',
    name: 'Rosca Bíceps Alternada',
    shortName: 'Rosca Bíceps',
    category: 'forca',
    categoryLabel: 'Força',
    muscleGroup: 'Bíceps e antebraços',
    shortCue: 'Cotovelos colados nas costelas, suba um braço por vez',
    postureTips: [
      'Trave os cotovelos ao lado do tronco sem deixar avançar.',
      'Gire a palma para o rosto durante a subida para ativar o pico do bíceps.',
      'Estenda quase por completo na descida sem perder tensão.',
    ],
    minLevel: 'iniciante',
    cycleSec: 2.6,
    repsByLevel: {
      iniciante: '3× 10 cada braço',
      intermediario: '3× 12 cada braço',
      avancado: '4× 15 cada braço (cadência 2-1-3)',
    },
    restByLevel: { iniciante: '50s', intermediario: '40s', avancado: '30s' },
    progressionNote: {
      iniciante: 'Ritmo cadenciado priorizando técnica limpa.',
      intermediario: 'Elimine qualquer impulso de quadril ou ombro.',
      avancado: 'Segure 3 segundos na fase de descida.',
    },
    usesDumbbells: true,
  },
  {
    id: 'calf-raise',
    name: 'Elevação de Panturrilha',
    shortName: 'Panturrilha',
    category: 'forca',
    categoryLabel: 'Força',
    muscleGroup: 'Panturrilhas e estabilidade do tornozelo',
    shortCue: 'Suba na ponta dos pés, pause no alto e desça controlado',
    postureTips: [
      'Mantenha o peso distribuído entre o dedão e o dedinho.',
      'Pause por 1 segundo no ponto mais alto.',
      'Desça sem deixar o calcanhar bater forte no chão.',
    ],
    minLevel: 'iniciante',
    cycleSec: 2.4,
    repsByLevel: {
      iniciante: '3× 12 reps (bilateral)',
      intermediario: '4× 18 reps (pausa 1s no topo)',
      avancado: '4× 22 reps (cadência lenta)',
    },
    restByLevel: { iniciante: '40s', intermediario: '30s', avancado: '20s' },
    progressionNote: {
      iniciante: 'Se precisar, apoie a ponta dos dedos em uma parede.',
      intermediario: 'Faça com 1 segundo firme de pico de contração.',
      avancado: 'Pode evoluir para execução unilateral.',
    },
  },
  {
    id: 'jumping-jacks',
    name: 'Polichinelo Dinâmico',
    shortName: 'Polichinelo',
    category: 'cardio',
    categoryLabel: 'Cardio',
    muscleGroup: 'Corpo inteiro e cardiorrespiratório',
    shortCue: 'Salte afastando as pernas e suba os braços retos até bater as palmas acima da cabeça',
    postureTips: [
      'Suba os braços retos pelas laterais até bater as palmas bem acima da cabeça.',
      'Afaste as pernas no salto e amorteça o pouso na ponta dos pés.',
      'Versão iniciante: alterne passos laterais subindo os braços até o alto.',
    ],
    minLevel: 'iniciante',
    cycleSec: 1.35,
    repsByLevel: {
      iniciante: '3× 25s (sem salto se preferir)',
      intermediario: '4× 40s ritmo constante',
      avancado: '5× 55s alta cadência',
    },
    restByLevel: { iniciante: '45s', intermediario: '30s', avancado: '20s' },
    progressionNote: {
      iniciante: 'Sem impacto: dê um passo lateral enquanto eleva os braços.',
      intermediario: 'Salto leve e contínuo mantendo respiração regular.',
      avancado: 'Acelere os últimos 15 segundos de cada bloco.',
    },
  },
  {
    id: 'high-knees',
    name: 'Corrida Parada / Joelhos Altos',
    shortName: 'Joelhos Altos',
    category: 'cardio',
    categoryLabel: 'Cardio',
    muscleGroup: 'Core, flexores do quadril e cardio',
    shortCue: 'Alterne joelhos até a altura do quadril com braços ativos',
    postureTips: [
      'Tronco ereto — não incline as costas para trás para subir o joelho.',
      'Coordene braço oposto com a perna que sobe.',
      'Aterrisse silenciosamente com os pés leves.',
    ],
    minLevel: 'intermediario',
    cycleSec: 1.15,
    repsByLevel: {
      iniciante: '3× 25s (marcha alta sem salto)',
      intermediario: '4× 35s trote firme',
      avancado: '5× 45s sprint estacionário',
    },
    restByLevel: { iniciante: '45s', intermediario: '30s', avancado: '20s' },
    progressionNote: {
      iniciante: 'Faça em marcha firme elevando um joelho por vez.',
      intermediario: 'Suba o joelho próximo da linha do umbigo.',
      avancado: 'Ritmo máximo mantendo braços em bombeamento contínuo.',
    },
  },
  {
    id: 'boxing-guard',
    name: 'Guarda de Boxe & Jab/Direto',
    shortName: 'Boxe / Jab',
    category: 'luta',
    categoryLabel: 'Luta & Agilidade',
    muscleGroup: 'Ombros, core, giro de quadril e coordenação',
    shortCue: 'Mãos no queixo, gira o quadril e recolhe rápido',
    postureTips: [
      'Mantenha o queixo levemente encaixado e a guarda alta junto às maçãs do rosto.',
      'O soco nasce do giro do pé e do quadril, não só do braço.',
      'Puxe a mão de volta ao rosto na mesma velocidade que saiu.',
    ],
    minLevel: 'iniciante',
    cycleSec: 1.75,
    repsByLevel: {
      iniciante: '3× 30s jab-direto cadenciado',
      intermediario: '4× 45s sequências jab-direto',
      avancado: '5× 60s combinações rápidas',
    },
    restByLevel: { iniciante: '45s', intermediario: '30s', avancado: '20s' },
    progressionNote: {
      iniciante: 'Priorize guarda limpa e giro de ombro.',
      intermediario: 'Solte o ar curto ("tss") a cada golpe.',
      avancado: 'Acelere recolhimento e micro-esquiva entre sequências.',
    },
  },
  {
    id: 'trunk-twist',
    name: 'Torção de Tronco (Core Ativo)',
    shortName: 'Torção Core',
    category: 'mobilidade',
    categoryLabel: 'Core & Mobilidade',
    muscleGroup: 'Oblíquos, coluna torácica e lombar',
    shortCue: 'Quadril apontando para frente, gire apenas a parte alta',
    postureTips: [
      'Flexione levemente os joelhos para proteger a lombar.',
      'Acompanhe o movimento com o olhar para trabalhar a torácica.',
      'Volte ao centro ativando o abdômen antes de girar para o outro lado.',
    ],
    minLevel: 'iniciante',
    cycleSec: 2.8,
    repsByLevel: {
      iniciante: '2× 10 giros suaves',
      intermediario: '3× 14 giros controlados',
      avancado: '3× 20 giros com pausa isométrica',
    },
    restByLevel: { iniciante: '30s', intermediario: '25s', avancado: '20s' },
    progressionNote: {
      iniciante: 'Giro suave sem forçar a coluna lombar.',
      intermediario: 'Aumente a amplitude mantendo o quadril firme.',
      avancado: 'Segure 1s em cada extremo expirando completamente.',
    },
  },
  {
    id: 'side-stretch',
    name: 'Alongamento Vertical Alternado',
    shortName: 'Along. Braços',
    category: 'mobilidade',
    categoryLabel: 'Mobilidade',
    muscleGroup: 'Ombros, dorsais e alongamento da coluna',
    shortCue: 'Eleve um braço reto para cima e alterne devagar com o outro',
    postureTips: [
      'Mantenha os dois pés firmes e o tronco alinhado sem inclinar de lado.',
      'Estique o braço bem reto acima da cabeça alcançando o teto.',
      'Desça suavemente enquanto prepara a subida do outro braço.',
    ],
    minLevel: 'iniciante',
    cycleSec: 3.6,
    repsByLevel: {
      iniciante: '2× 10 elevações cada braço',
      intermediario: '2× 14 elevações cada braço',
      avancado: '3× 16 elevações com pausa no alto',
    },
    restByLevel: { iniciante: '15s', intermediario: '10s', avancado: '10s' },
    progressionNote: {
      iniciante: 'Suba até uma altura confortável respirando profundamente.',
      intermediario: 'Segure 1 segundo no ponto mais alto alongando bem o dorsal.',
      avancado: 'Inspire na subida crescendo a coluna e expire ao descer.',
    },
  },
];

export const SPORTS_EXERCISE_MAP: Record<SportsExerciseId, SportsExerciseDef> =
  SPORTS_EXERCISE_REPERTOIRE.reduce(
    (acc, ex) => {
      acc[ex.id] = ex;
      return acc;
    },
    {} as Record<SportsExerciseId, SportsExerciseDef>
  );

export const DEFAULT_SPORTS_TRAINER_CONFIG: SportsTrainerConfig = {
  level: 'iniciante',
  goal: 'condicionamento',
  activeExercise: 'jumping-jacks',
  isSimulating: true,
  tempoScale: 1.0,
  viewMode: 'split',
};

export function getExerciseWeightLabel(
  exerciseId: SportsExerciseId | undefined,
  level: FitnessLevel = 'iniciante'
): string | null {
  if (!exerciseId) return null;
  const def = SPORTS_EXERCISE_MAP[exerciseId];
  if (!def?.usesDumbbells) return null;
  switch (exerciseId) {
    case 'dumbbell-squat':
      return level === 'iniciante' ? '2× 4 kg' : level === 'intermediario' ? '2× 8 kg' : '2× 14 kg';
    case 'overhead-press':
      return level === 'iniciante' ? '2× 3 kg' : level === 'intermediario' ? '2× 6 kg' : '2× 10 kg';
    case 'bicep-curl':
      return level === 'iniciante' ? '2× 3 kg' : level === 'intermediario' ? '2× 6 kg' : '2× 10 kg';
    case 'lateral-raise':
      return level === 'iniciante' ? '2× 2 kg' : level === 'intermediario' ? '2× 4 kg' : '2× 6 kg';
    case 'front-raise':
      return level === 'iniciante' ? '2× 2 kg' : level === 'intermediario' ? '2× 4 kg' : '2× 6 kg';
    default:
      return level === 'iniciante' ? '2× 2 kg' : level === 'intermediario' ? '2× 5 kg' : '2× 8 kg';
  }
}

export function getExerciseDumbbellScale(
  exerciseId: SportsExerciseId | undefined,
  level: FitnessLevel = 'iniciante'
): number {
  const lvBoost = level === 'iniciante' ? 0.96 : level === 'intermediario' ? 1.12 : 1.28;
  switch (exerciseId) {
    case 'dumbbell-squat':
      return 1.24 * lvBoost;
    case 'overhead-press':
      return 1.22 * lvBoost;
    case 'bicep-curl':
      return 1.06 * lvBoost;
    case 'lateral-raise':
    case 'front-raise':
      return 0.94 * lvBoost;
    default:
      return 1.0 * lvBoost;
  }
}

export function getSportsExerciseById(id?: string): SportsExerciseDef {
  if (id && id in SPORTS_EXERCISE_MAP) {
    return SPORTS_EXERCISE_MAP[id as SportsExerciseId];
  }
  return SPORTS_EXERCISE_MAP.squat;
}

export interface WorkoutPlanResult {
  title: string;
  levelLabel: string;
  goalLabel: string;
  durationLabel: string;
  warmUpNote: string;
  coolDownNote: string;
  exercises: Array<{
    exercise: SportsExerciseDef;
    prescription: string;
    rest: string;
  }>;
}

const GOAL_EXERCISE_SEQUENCES: Record<SportsGoal, Record<FitnessLevel, SportsExerciseId[]>> = {
  condicionamento: {
    iniciante: ['shoulder-rolls', 'squat', 'calf-raise', 'overhead-press', 'trunk-twist', 'side-stretch'],
    intermediario: ['jumping-jacks', 'dumbbell-squat', 'bicep-curl', 'boxing-guard', 'front-raise', 'trunk-twist'],
    avancado: ['high-knees', 'lunge', 'dumbbell-squat', 'boxing-guard', 'overhead-press', 'jumping-jacks'],
  },
  forca: {
    iniciante: ['squat', 'overhead-press', 'calf-raise', 'bicep-curl', 'front-raise', 'side-stretch'],
    intermediario: ['dumbbell-squat', 'lunge', 'overhead-press', 'lateral-raise', 'bicep-curl', 'trunk-twist'],
    avancado: ['lunge', 'dumbbell-squat', 'lateral-raise', 'front-raise', 'overhead-press', 'bicep-curl'],
  },
  emagrecimento: {
    iniciante: ['jumping-jacks', 'squat', 'trunk-twist', 'boxing-guard', 'calf-raise', 'side-stretch'],
    intermediario: ['high-knees', 'jumping-jacks', 'dumbbell-squat', 'boxing-guard', 'lunge', 'trunk-twist'],
    avancado: ['boxing-guard', 'high-knees', 'lunge', 'jumping-jacks', 'dumbbell-squat', 'lateral-raise'],
  },
  mobilidade: {
    iniciante: ['side-stretch', 'shoulder-rolls', 'trunk-twist', 'calf-raise', 'squat'],
    intermediario: ['trunk-twist', 'side-stretch', 'lunge', 'shoulder-rolls', 'overhead-press', 'squat'],
    avancado: ['lunge', 'trunk-twist', 'front-raise', 'lateral-raise', 'side-stretch', 'overhead-press'],
  },
};

export function getSportsLevelCounts(level: FitnessLevel = 'iniciante'): {
  totalSets: number;
  targetReps: number;
} {
  if (level === 'avancado') return { totalSets: 3, targetReps: 5 };
  if (level === 'intermediario') return { totalSets: 2, targetReps: 5 };
  return { totalSets: 2, targetReps: 4 };
}

export function buildWorkoutPlan(
  level: FitnessLevel = 'iniciante',
  goal: SportsGoal = 'condicionamento'
): WorkoutPlanResult {
  const lvMeta = FITNESS_LEVEL_OPTIONS.find((l) => l.id === level) ?? FITNESS_LEVEL_OPTIONS[0];
  const goalMeta = SPORTS_GOAL_OPTIONS.find((g) => g.id === goal) ?? SPORTS_GOAL_OPTIONS[0];
  const rawIds = GOAL_EXERCISE_SEQUENCES[goal]?.[level] ?? GOAL_EXERCISE_SEQUENCES.condicionamento.iniciante;
  const uniqueIds = Array.from(new Set(rawIds));
  const durationLabel =
    level === 'iniciante' ? '20–25 min' : level === 'intermediario' ? '30–35 min' : '40–45 min';

  return {
    title: `Treino ${lvMeta.label} · ${goalMeta.label}`,
    levelLabel: lvMeta.label,
    goalLabel: goalMeta.label,
    durationLabel,
    warmUpNote:
      level === 'iniciante'
        ? '3 min de mobilidade articular suave e respiração nasal'
        : level === 'intermediario'
          ? '4 min de aquecimento progressivo elevando a frequência'
          : '5 min de ativação articular + ritmo acelerado',
    coolDownNote: '2–3 min de alongamento lateral e respiração profunda para desacelerar.',
    exercises: uniqueIds.map((id) => {
      const exercise = SPORTS_EXERCISE_MAP[id];
      return {
        exercise,
        prescription: exercise.repsByLevel[level],
        rest: exercise.restByLevel[level],
      };
    }),
  };
}

export interface SportsExerciseHandPose {
  x: number;
  y: number;
  rotate: number;
  wristWave: number;
  scale: number;
  backView: number;
  curl: number;
  thumbAngle: number;
  thumbOppose: number;
  spread: number;
}

export interface SportsExerciseFrame {
  bodyOffsetX: number;
  bodyOffsetY: number;
  plantFeet: boolean; // true = counter-shift floorY so shoes remain firmly glued to the ground while torso/hips drop
  shoulderDropY: number;
  shoulderShiftX: number;
  shoulderTilt: number;
  torsoYaw: number;
  headPitch: number;
  headTilt: number;
  headYaw: number;
  leftHipShift: number;
  rightHipShift: number;
  leftKneeX: number;
  leftKneeY: number;
  rightKneeX: number;
  rightKneeY: number;
  leftKneeBend: number;
  rightKneeBend: number;
  leftAnkleX: number;
  leftAnkleY: number;
  rightAnkleX: number;
  rightAnkleY: number;
  leftHeelLift: number;
  rightHeelLift: number;
  leftFootScaleY: number;
  rightFootScaleY: number;
  leftHand: SportsExerciseHandPose;
  rightHand: SportsExerciseHandPose;
  repPhase: number; // 0..1 progress inside rep
  phaseLabel: string;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothWave(p: number): number {
  return 0.5 - 0.5 * Math.cos(clamp01(p) * Math.PI * 2);
}

/**
 * Pure 60fps biomechanical rig keyframes for each exercise in the repertoire.
 * Drives full-body SVG translation, torso tilt/yaw, knees, ankles, heels, and both articulated hands.
 */
export function computeSportsExerciseFrame(
  exerciseId: SportsExerciseId,
  elapsedSec: number,
  tempoScale = 1.0,
  isMale = false
): SportsExerciseFrame {
  const def = SPORTS_EXERCISE_MAP[exerciseId] ?? SPORTS_EXERCISE_MAP.squat;
  const speed = Math.max(0.55, Math.min(1.65, tempoScale));
  const cycle = Math.max(0.75, def.cycleSec / speed);
  const repPhase = ((elapsedSec % cycle) + cycle) % cycle / cycle;
  const wave = Math.sin(repPhase * Math.PI * 2);
  const posWave = smoothWave(repPhase); // 0 -> 1 -> 0
  const halfWave = Math.sin(repPhase * Math.PI); // 0 -> 1 -> 0 faster peak
  const sideFlip = wave >= 0 ? 1 : -1;
  const sideEase = Math.sin(repPhase * Math.PI * 2);

  // Neutral athletic base offsets — straight relaxed arms hanging naturally beside outer thighs (no chicken-wing bow!)
  const lxBase = isMale ? 60 : 66;
  const rxBase = isMale ? 240 : 234;
  const restHandY = isMale ? 536 : 530;

  const base: SportsExerciseFrame = {
    bodyOffsetX: 0,
    bodyOffsetY: 0,
    plantFeet: true,
    shoulderDropY: 0,
    shoulderShiftX: 0,
    shoulderTilt: 0,
    torsoYaw: 0,
    headPitch: 0,
    headTilt: 0,
    headYaw: 0,
    leftHipShift: 0,
    rightHipShift: 0,
    leftKneeX: 0,
    leftKneeY: 0,
    rightKneeX: 0,
    rightKneeY: 0,
    leftKneeBend: 0,
    rightKneeBend: 0,
    leftAnkleX: 0,
    leftAnkleY: 0,
    rightAnkleX: 0,
    rightAnkleY: 0,
    leftHeelLift: 0,
    rightHeelLift: 0,
    leftFootScaleY: 1,
    rightFootScaleY: 1,
    leftHand: {
      x: lxBase,
      y: restHandY,
      rotate: -165,
      wristWave: 0,
      scale: 0.90,
      backView: 0.85,
      curl: 0.35,
      thumbAngle: -24,
      thumbOppose: 0.25,
      spread: 2,
    },
    rightHand: {
      x: rxBase,
      y: restHandY,
      rotate: 165,
      wristWave: 0,
      scale: 0.90,
      backView: 0.85,
      curl: 0.35,
      thumbAngle: -24,
      thumbOppose: 0.25,
      spread: 2,
    },
    repPhase,
    phaseLabel: 'Em posição',
  };

  switch (exerciseId) {
    case 'squat': {
      // Smooth hip hinge + deep controlled squat aligned 1:1 with lateral view (68 side -> 132 front)
      const depth = Math.pow(posWave, 1.08);
      base.plantFeet = true;
      base.bodyOffsetY = depth * 132;
      base.shoulderDropY = depth * 5.0;
      base.leftHipShift = 0;
      base.rightHipShift = 0;
      base.leftKneeX = -10 - depth * 28;
      base.rightKneeX = 10 + depth * 28;
      base.leftKneeY = -depth * 74;
      base.rightKneeY = -depth * 74;
      base.leftKneeBend = depth * 0.98;
      base.rightKneeBend = depth * 0.98;
      base.leftAnkleX = -16;
      base.rightAnkleX = 16;
      base.headPitch = -depth * 4.5;
      base.leftHand = {
        x: lerpNum(lxBase, 112, depth),
        y: lerpNum(restHandY - 12, 304, depth),
        rotate: lerpNum(-155, -22, depth),
        wristWave: 0,
        scale: lerpNum(0.90, 0.96, depth),
        backView: lerpNum(0.85, 0.18, depth),
        curl: lerpNum(0.32, 0.68, depth),
        thumbAngle: -32,
        thumbOppose: 0.5,
        spread: 0,
      };
      base.rightHand = {
        x: lerpNum(rxBase, 188, depth),
        y: lerpNum(restHandY - 12, 304, depth),
        rotate: lerpNum(155, 22, depth),
        wristWave: 0,
        scale: lerpNum(0.90, 0.96, depth),
        backView: lerpNum(0.85, 0.18, depth),
        curl: lerpNum(0.32, 0.68, depth),
        thumbAngle: -32,
        thumbOppose: 0.5,
        spread: 0,
      };
      base.phaseLabel = depth > 0.72 ? 'Segure na base' : repPhase < 0.5 ? 'Descendo' : 'Empurre o chão';
      break;
    }

    case 'dumbbell-squat': {
      // Deep grounded squat aligned 1:1 with lateral view (10+58 side -> 19+113 = 132 front)
      const depth = Math.pow(posWave, 1.08);
      base.plantFeet = true;
      base.bodyOffsetY = 19 + depth * 113;
      base.shoulderDropY = depth * 4.0;
      base.leftKneeX = -18 - depth * 24;
      base.rightKneeX = 18 + depth * 24;
      base.leftKneeY = -12 - depth * 64;
      base.rightKneeY = -12 - depth * 64;
      base.leftKneeBend = 0.24 + depth * 0.74;
      base.rightKneeBend = 0.24 + depth * 0.74;
      base.headPitch = -depth * 4.0;
      base.leftAnkleX = -32;
      base.rightAnkleX = 32;
      base.leftHand = {
        x: lerpNum(56, 54, depth),
        y: lerpNum(298, 292, depth),
        rotate: lerpNum(-16, -12, depth),
        wristWave: 0,
        scale: lerpNum(1.06, 1.12, depth),
        backView: 0.14,
        curl: 0.96,
        thumbAngle: -46,
        thumbOppose: 0.78,
        spread: -2,
      };
      base.rightHand = {
        x: lerpNum(244, 246, depth),
        y: lerpNum(298, 292, depth),
        rotate: lerpNum(16, 12, depth),
        wristWave: 0,
        scale: lerpNum(1.06, 1.12, depth),
        backView: 0.14,
        curl: 0.96,
        thumbAngle: -46,
        thumbOppose: 0.78,
        spread: -2,
      };
      base.phaseLabel = depth > 0.72 ? 'Segure com carga' : repPhase < 0.5 ? 'Descendo' : 'Subida firme';
      break;
    }

    case 'jumping-jacks': {
      // Textbook jumping jack: closed feet & straight arms down -> airborne jump, wide straight legs, full T-arc straight arms meeting overhead!
      const open = posWave;
      const armTheta = open * Math.PI;
      const wideSweep = Math.sin(armTheta);
      // Genuine upward jump aligned 1:1 with lateral view (20+14 side -> 39+27 front)
      const airLift = open * 39 + wideSweep * 27;
      const landDip = (1 - open) * (1 - open) * 5;
      base.plantFeet = false;
      base.bodyOffsetY = -airLift + landDip;
      base.shoulderDropY = -open * 20;
      base.leftKneeX = lerpNum(6, -46, open);
      base.rightKneeX = lerpNum(-6, 46, open);
      base.leftAnkleX = lerpNum(12, -84, open);
      base.rightAnkleX = lerpNum(-12, 84, open);
      base.leftAnkleY = -open * 12;
      base.rightAnkleY = -open * 12;
      base.leftHeelLift = open * 0.35 + wideSweep * 0.25;
      base.rightHeelLift = open * 0.35 + wideSweep * 0.25;
      // Straight athletic legs — NO squat knee bend!
      base.leftKneeBend = (1 - open) * 0.05;
      base.rightKneeBend = (1 - open) * 0.05;
      base.leftHand = {
        x: lerpNum(lxBase, 140, open) - wideSweep * 172,
        y: lerpNum(restHandY, 78, open) - wideSweep * 8,
        rotate: lerpNum(-172, -4, open),
        wristWave: wideSweep * 6,
        scale: lerpNum(0.88, 0.94, open),
        backView: lerpNum(0.32, 0.08, open),
        curl: 0.04,
        thumbAngle: -22,
        thumbOppose: 0.14,
        spread: 6,
      };
      base.rightHand = {
        x: lerpNum(rxBase, 160, open) + wideSweep * 172,
        y: lerpNum(restHandY, 78, open) - wideSweep * 8,
        rotate: lerpNum(172, 4, open),
        wristWave: -wideSweep * 6,
        scale: lerpNum(0.88, 0.94, open),
        backView: lerpNum(0.32, 0.08, open),
        curl: 0.04,
        thumbAngle: -22,
        thumbOppose: 0.14,
        spread: 6,
      };
      base.phaseLabel = open > 0.78 ? 'Palmas no alto!' : open < 0.20 ? 'Fecha junto' : 'Abrindo braços!';
      break;
    }

    case 'overhead-press': {
      // Wide, solidly planted soft-knee stance aligned 1:1 with lateral view (10 side -> 19 front)
      const press = posWave;
      base.plantFeet = true;
      base.bodyOffsetY = 19;
      base.shoulderDropY = -press * 7;
      base.leftKneeBend = 0.28;
      base.rightKneeBend = 0.28;
      base.leftKneeX = -26;
      base.rightKneeX = 26;
      base.leftKneeY = -12;
      base.rightKneeY = -12;
      base.leftAnkleX = -34;
      base.rightAnkleX = 34;
      base.headPitch = -press * 2.5;
      base.leftHand = {
        x: lerpNum(20, 32, press),
        y: lerpNum(304, 112, press),
        rotate: lerpNum(-16, -4, press),
        wristWave: 0,
        scale: lerpNum(1.14, 1.18, press),
        backView: 0.12,
        curl: 0.96,
        thumbAngle: -46,
        thumbOppose: 0.78,
        spread: -2,
      };
      base.rightHand = {
        x: lerpNum(280, 268, press),
        y: lerpNum(304, 112, press),
        rotate: lerpNum(16, 4, press),
        wristWave: 0,
        scale: lerpNum(1.14, 1.18, press),
        backView: 0.12,
        curl: 0.96,
        thumbAngle: -46,
        thumbOppose: 0.78,
        spread: -2,
      };
      base.phaseLabel = press > 0.7 ? 'Extensão no topo' : repPhase < 0.5 ? 'Empurrando' : 'Descida controlada';
      break;
    }

    case 'lateral-raise': {
      // Wide planted athletic base with softly bent knees aligned 1:1 with lateral view (10 side -> 19 front)
      const lift = posWave;
      base.plantFeet = true;
      base.bodyOffsetY = 19;
      base.shoulderDropY = -lift * 5.0;
      base.leftKneeBend = 0.28;
      base.rightKneeBend = 0.28;
      base.leftKneeX = -26;
      base.rightKneeX = 26;
      base.leftKneeY = -12;
      base.rightKneeY = -12;
      base.leftAnkleX = -34;
      base.rightAnkleX = 34;
      base.leftHand = {
        x: lerpNum(lxBase, isMale ? -58 : -62, lift),
        y: lerpNum(restHandY, 318, lift),
        rotate: lerpNum(-172, -92, lift),
        wristWave: 0,
        scale: 1.06,
        backView: lerpNum(0.85, 0.94, lift),
        curl: 0.94,
        thumbAngle: -42,
        thumbOppose: 0.68,
        spread: -2,
      };
      base.rightHand = {
        x: lerpNum(rxBase, isMale ? 358 : 362, lift),
        y: lerpNum(restHandY, 318, lift),
        rotate: lerpNum(172, 92, lift),
        wristWave: 0,
        scale: 1.06,
        backView: lerpNum(0.85, 0.94, lift),
        curl: 0.94,
        thumbAngle: -42,
        thumbOppose: 0.68,
        spread: -2,
      };
      base.phaseLabel = lift > 0.72 ? 'Segure nos ombros' : repPhase < 0.5 ? 'Elevando' : 'Freando a descida';
      break;
    }

    case 'front-raise': {
      // Wide planted athletic base with soft knees aligned 1:1 with lateral view (10 side -> 19 front)
      const leftLift = Math.pow(Math.max(0, sideEase), 0.85);
      const rightLift = Math.pow(Math.max(0, -sideEase), 0.85);
      base.plantFeet = true;
      base.bodyOffsetY = 19;
      base.shoulderDropY = -(leftLift + rightLift) * 4.0;
      base.shoulderTilt = (rightLift - leftLift) * 2.5;
      base.torsoYaw = (rightLift - leftLift) * 9;
      base.leftKneeBend = 0.28;
      base.rightKneeBend = 0.28;
      base.leftKneeX = -26;
      base.rightKneeX = 26;
      base.leftKneeY = -12;
      base.rightKneeY = -12;
      base.leftAnkleX = -34;
      base.rightAnkleX = 34;
      base.leftHand = {
        x: lerpNum(lxBase, 84, leftLift),
        y: lerpNum(restHandY, 314, leftLift),
        rotate: lerpNum(-172, -10, leftLift),
        wristWave: 0,
        scale: lerpNum(1.04, 1.12, leftLift),
        backView: 0.92,
        curl: 0.96,
        thumbAngle: -44,
        thumbOppose: 0.76,
        spread: -2,
      };
      base.rightHand = {
        x: lerpNum(rxBase, 216, rightLift),
        y: lerpNum(restHandY, 314, rightLift),
        rotate: lerpNum(172, 10, rightLift),
        wristWave: 0,
        scale: lerpNum(1.04, 1.12, rightLift),
        backView: 0.92,
        curl: 0.96,
        thumbAngle: -44,
        thumbOppose: 0.76,
        spread: -2,
      };
      base.phaseLabel = leftLift > 0.25 ? 'Halter esquerdo à frente' : rightLift > 0.25 ? 'Halter direito à frente' : 'Troca controlada';
      break;
    }

    case 'bicep-curl': {
      // Wide planted soft-knee stance aligned 1:1 with lateral view (10 side -> 19 front)
      const leftCurl = Math.max(0, sideEase);
      const rightCurl = Math.max(0, -sideEase);
      base.plantFeet = true;
      base.bodyOffsetY = 19;
      base.leftKneeBend = 0.28;
      base.rightKneeBend = 0.28;
      base.leftKneeX = -26;
      base.rightKneeX = 26;
      base.leftKneeY = -12;
      base.rightKneeY = -12;
      base.leftAnkleX = -34;
      base.rightAnkleX = 34;
      base.shoulderTilt = (rightCurl - leftCurl) * 2.5;
      base.torsoYaw = (rightCurl - leftCurl) * 6.0;
      base.leftHand = {
        x: lerpNum(lxBase, 64, leftCurl),
        y: lerpNum(restHandY, 312, leftCurl),
        rotate: lerpNum(-172, -8, leftCurl),
        wristWave: 0,
        scale: lerpNum(1.04, 1.12, leftCurl),
        backView: lerpNum(0.84, 0.06, leftCurl),
        curl: lerpNum(0.75, 0.98, leftCurl),
        thumbAngle: -45,
        thumbOppose: 0.76,
        spread: -2,
      };
      base.rightHand = {
        x: lerpNum(rxBase, 236, rightCurl),
        y: lerpNum(restHandY, 312, rightCurl),
        rotate: lerpNum(172, 8, rightCurl),
        wristWave: 0,
        scale: lerpNum(1.04, 1.12, rightCurl),
        backView: lerpNum(0.84, 0.06, rightCurl),
        curl: lerpNum(0.75, 0.98, rightCurl),
        thumbAngle: -45,
        thumbOppose: 0.76,
        spread: -2,
      };
      base.phaseLabel = leftCurl > 0.25 ? 'Subida esquerda' : rightCurl > 0.25 ? 'Subida direita' : 'Troca de braço';
      break;
    }

    case 'lunge': {
      // Unmistakable asymmetric alternating split lunge aligned 1:1 with lateral view (56 side -> 108 front)
      const depth = Math.abs(wave);
      const isLeftFront = sideFlip > 0;
      base.plantFeet = true;
      base.bodyOffsetY = depth * 108;
      base.bodyOffsetX = (isLeftFront ? -1 : 1) * depth * 20;
      base.torsoYaw = (isLeftFront ? 1 : -1) * depth * 32;
      base.headYaw = (isLeftFront ? -1 : 1) * depth * 20;
      base.leftKneeX = isLeftFront ? -22 * depth : 14 * depth;
      base.rightKneeX = isLeftFront ? -14 * depth : 22 * depth;
      base.leftKneeY = isLeftFront ? -depth * 56 : -depth * 24;
      base.rightKneeY = isLeftFront ? -depth * 24 : -depth * 56;
      base.leftKneeBend = isLeftFront ? depth * 0.94 : depth * 0.52;
      base.rightKneeBend = isLeftFront ? depth * 0.52 : depth * 0.94;
      base.leftAnkleX = isLeftFront ? -depth * 36 : depth * 20;
      base.rightAnkleX = isLeftFront ? depth * 20 : -depth * 36;
      base.leftHeelLift = isLeftFront ? 0 : depth * 0.85;
      base.rightHeelLift = isLeftFront ? depth * 0.85 : 0;
      base.leftFootScaleY = isLeftFront ? 1.12 : 0.78;
      base.rightFootScaleY = isLeftFront ? 0.78 : 1.12;
      base.leftHand = {
        x: lerpNum(lxBase, isLeftFront ? 104 : 84, depth),
        y: lerpNum(restHandY - 10, isLeftFront ? 430 : 350, depth),
        rotate: lerpNum(-168, isLeftFront ? -46 : -18, depth),
        wristWave: 0,
        scale: 0.90,
        backView: 0.65,
        curl: 0.72,
        thumbAngle: -30,
        thumbOppose: 0.5,
        spread: 0,
      };
      base.rightHand = {
        x: lerpNum(rxBase, isLeftFront ? 216 : 196, depth),
        y: lerpNum(restHandY - 10, isLeftFront ? 350 : 430, depth),
        rotate: lerpNum(168, isLeftFront ? 18 : 46, depth),
        wristWave: 0,
        scale: 0.90,
        backView: 0.65,
        curl: 0.72,
        thumbAngle: -30,
        thumbOppose: 0.5,
        spread: 0,
      };
      base.phaseLabel = depth > 0.55 ? (isLeftFront ? 'Avanço esquerdo' : 'Avanço direito') : 'Trocando base';
      break;
    }

    case 'high-knees': {
      const leftUp = Math.max(0, sideEase);
      const rightUp = Math.max(0, -sideEase);
      const bounce = Math.abs(sideEase) * 31;
      base.plantFeet = false;
      base.bodyOffsetY = -bounce;
      base.torsoYaw = (rightUp - leftUp) * 16;
      base.shoulderTilt = (leftUp - rightUp) * 4.0;
      base.leftKneeX = -leftUp * 16;
      base.rightKneeX = rightUp * 16;
      base.leftKneeY = -leftUp * 142;
      base.rightKneeY = -rightUp * 142;
      base.leftKneeBend = leftUp * 1.0;
      base.rightKneeBend = rightUp * 1.0;
      base.leftAnkleY = -leftUp * 188;
      base.rightAnkleY = -rightUp * 188;
      base.leftHeelLift = leftUp * 0.85 + rightUp * 0.14;
      base.rightHeelLift = rightUp * 0.85 + leftUp * 0.14;
      base.leftFootScaleY = 1 + leftUp * 0.22;
      base.rightFootScaleY = 1 + rightUp * 0.22;
      base.leftHand = {
        x: lerpNum(lxBase, 108, rightUp),
        y: lerpNum(restHandY - 18, 304, rightUp),
        rotate: lerpNum(-150, -16, rightUp),
        wristWave: 0,
        scale: 0.92,
        backView: 0.55,
        curl: 0.90,
        thumbAngle: -38,
        thumbOppose: 0.65,
        spread: -2,
      };
      base.rightHand = {
        x: lerpNum(rxBase, 192, leftUp),
        y: lerpNum(restHandY - 18, 304, leftUp),
        rotate: lerpNum(150, 16, leftUp),
        wristWave: 0,
        scale: 0.92,
        backView: 0.55,
        curl: 0.90,
        thumbAngle: -38,
        thumbOppose: 0.65,
        spread: -2,
      };
      base.phaseLabel = leftUp > rightUp ? 'Joelho esquerdo alto' : 'Joelho direito alto';
      break;
    }

    case 'boxing-guard': {
      // Athletic boxing stance aligned 1:1 with lateral view (18 side -> 35 front)
      const jab = Math.max(0, Math.sin(repPhase * Math.PI * 2));
      const cross = Math.max(0, Math.sin((repPhase + 0.5) * Math.PI * 2));
      const jabPunch = Math.pow(jab, 1.35);
      const crossPunch = Math.pow(cross, 1.35);
      const bounce = Math.abs(Math.sin(repPhase * Math.PI * 4)) * 9;
      base.plantFeet = true;
      base.bodyOffsetY = 35 - bounce;
      base.torsoYaw = -22 + crossPunch * 44 - jabPunch * 18;
      base.headYaw = 10 - crossPunch * 14;
      base.headPitch = 5.5;
      base.leftKneeX = -16;
      base.rightKneeX = 16;
      base.leftKneeY = -22;
      base.rightKneeY = -22;
      base.leftAnkleX = -20;
      base.rightAnkleX = 22;
      base.leftKneeBend = 0.36;
      base.rightKneeBend = 0.36;
      base.leftHeelLift = 0.14;
      base.rightHeelLift = 0.24 + crossPunch * 0.32;
      base.leftHand = {
        x: lerpNum(112, 138, jabPunch),
        y: lerpNum(268, 294, jabPunch),
        rotate: lerpNum(-18, -6, jabPunch),
        wristWave: 0,
        scale: lerpNum(0.96, 1.18, jabPunch),
        backView: lerpNum(0.26, 0.95, jabPunch),
        curl: 0.96,
        thumbAngle: -48,
        thumbOppose: 0.80,
        spread: -2,
      };
      base.rightHand = {
        x: lerpNum(188, 158, crossPunch),
        y: lerpNum(268, 296, crossPunch),
        rotate: lerpNum(18, 8, crossPunch),
        wristWave: 0,
        scale: lerpNum(0.96, 1.22, crossPunch),
        backView: lerpNum(0.26, 0.95, crossPunch),
        curl: 0.96,
        thumbAngle: -48,
        thumbOppose: 0.80,
        spread: -2,
      };
      base.phaseLabel = jabPunch > 0.32 ? 'Jab longo!' : crossPunch > 0.32 ? 'Direto longo!' : 'Guarda relaxada';
      break;
    }

    case 'calf-raise': {
      const rise = Math.pow(posWave, 0.85);
      base.plantFeet = false;
      base.bodyOffsetY = -rise * 50;
      base.leftKneeBend = 0;
      base.rightKneeBend = 0;
      base.leftHeelLift = rise * 1.0;
      base.rightHeelLift = rise * 1.0;
      base.leftFootScaleY = 1 + rise * 0.16;
      base.rightFootScaleY = 1 + rise * 0.16;
      base.leftHand = {
        x: lxBase,
        y: restHandY - rise * 4,
        rotate: -168,
        wristWave: 0,
        scale: 0.88,
        backView: 0.86,
        curl: 0.35,
        thumbAngle: -24,
        thumbOppose: 0.3,
        spread: 2,
      };
      base.rightHand = {
        x: rxBase,
        y: restHandY - rise * 4,
        rotate: 168,
        wristWave: 0,
        scale: 0.88,
        backView: 0.86,
        curl: 0.35,
        thumbAngle: -24,
        thumbOppose: 0.3,
        spread: 2,
      };
      base.phaseLabel = rise > 0.72 ? 'Segure na ponta!' : repPhase < 0.5 ? 'Subindo' : 'Desça lento';
      break;
    }

    case 'shoulder-rolls': {
      // Alternate cleanly: first half rolls LEFT shoulder full circle, second half rolls RIGHT shoulder full circle
      const leftActive = repPhase < 0.5;
      const lP = leftActive ? clamp01(repPhase * 2) : 0;
      const rP = !leftActive ? clamp01((repPhase - 0.5) * 2) : 0;
      const thetaL = lP * Math.PI * 2;
      const thetaR = rP * Math.PI * 2;
      const lRollX = leftActive ? Math.sin(thetaL) : 0;
      const lLift = leftActive ? (1 - Math.cos(thetaL)) * 0.5 : 0; // 0 -> 1 (up) -> 0
      const rRollX = !leftActive ? Math.sin(thetaR) : 0;
      const rLift = !leftActive ? (1 - Math.cos(thetaR)) * 0.5 : 0; // 0 -> 1 (up) -> 0
      base.plantFeet = true;
      base.bodyOffsetY = 0;
      base.leftKneeBend = 0;
      base.rightKneeBend = 0;
      // Lift ONLY the active shoulder high (~18px) while keeping the opposite shoulder calm & level
      base.shoulderDropY = -(lLift + rLift) * 9.5;
      base.shoulderTilt = (lLift - rLift) * 8.5;
      base.shoulderShiftX = (lRollX + rRollX) * 6.5;
      base.torsoYaw = (rRollX - lRollX) * 14;
      base.headTilt = (rLift - lLift) * 2.2;
      base.headPitch = -(lLift + rLift) * 1.8;
      base.leftHand = {
        x: lxBase - 4 - lRollX * 14,
        y: restHandY - 6 - lLift * 36,
        rotate: -168 + lRollX * 14,
        wristWave: lRollX * 5,
        scale: 0.90,
        backView: 0.84,
        curl: 0.30,
        thumbAngle: -22,
        thumbOppose: 0.25,
        spread: 3,
      };
      base.rightHand = {
        x: rxBase + 4 + rRollX * 14,
        y: restHandY - 6 - rLift * 36,
        rotate: 168 - rRollX * 14,
        wristWave: -rRollX * 5,
        scale: 0.90,
        backView: 0.84,
        curl: 0.30,
        thumbAngle: -22,
        thumbOppose: 0.25,
        spread: 3,
      };
      base.phaseLabel = leftActive ? 'Rolando ombro esquerdo' : 'Rolando ombro direito';
      break;
    }

    case 'trunk-twist': {
      // Authentic upright thoracic rotation synced with side view (~56° athletic turn, planted hips)
      const twist = Math.sin(repPhase * Math.PI * 2);
      const yawRad = (twist * 56 * Math.PI) / 180;
      const sinY = Math.sin(yawRad);
      const cosY = Math.cos(yawRad);
      base.plantFeet = true;
      base.bodyOffsetY = 0;
      base.torsoYaw = twist * 56;
      base.headYaw = twist * 38;
      base.shoulderShiftX = twist * 24;
      base.shoulderTilt = -twist * 4.2;
      base.leftKneeBend = 0.04;
      base.rightKneeBend = 0.04;
      base.leftKneeX = -10;
      base.rightKneeX = 10;
      base.leftAnkleX = -16;
      base.rightAnkleX = 16;
      const guardCenterX = 150 + sinY * 54 + base.shoulderShiftX * 0.48;
      const halfGuard = 48 * Math.max(0.46, cosY);
      base.leftHand = {
        x: guardCenterX - halfGuard,
        y: 336 + twist * 5,
        rotate: -78 + twist * 28,
        wristWave: 0,
        scale: lerpNum(0.86, 0.96, clamp01(0.5 + twist * 0.5)),
        backView: clamp01(0.52 + twist * 0.24),
        curl: 0.52,
        thumbAngle: -28,
        thumbOppose: 0.38,
        spread: 1,
      };
      base.rightHand = {
        x: guardCenterX + halfGuard,
        y: 336 - twist * 5,
        rotate: 78 + twist * 28,
        wristWave: 0,
        scale: lerpNum(0.96, 0.86, clamp01(0.5 + twist * 0.5)),
        backView: clamp01(0.52 - twist * 0.24),
        curl: 0.52,
        thumbAngle: -28,
        thumbOppose: 0.38,
        spread: 1,
      };
      base.phaseLabel = twist > 0.25 ? 'Tronco e ombros →' : twist < -0.25 ? '← Tronco e ombros' : 'Centro firme';
      break;
    }

    case 'side-stretch': {
      // Alternating straight-up vertical arm reach: upright posture, straight resting arm, straight vertical overhead reach!
      const waveVal = Math.sin(repPhase * Math.PI * 2);
      const leftUp = Math.pow(Math.max(0, waveVal), 0.78);
      const rightUp = Math.pow(Math.max(0, -waveVal), 0.78);
      base.plantFeet = true;
      base.bodyOffsetX = 0;
      base.bodyOffsetY = 0;
      base.leftKneeBend = 0;
      base.rightKneeBend = 0;
      base.shoulderDropY = -(leftUp + rightUp) * 5.0;
      base.shoulderTilt = (rightUp - leftUp) * 3.8;
      base.headTilt = (rightUp - leftUp) * 2.2;
      base.torsoYaw = 0;
      base.leftAnkleX = -10;
      base.rightAnkleX = 10;
      base.leftHand = {
        x: lerpNum(lxBase, isMale ? 86 : 92, leftUp),
        y: lerpNum(restHandY, 114, leftUp),
        rotate: lerpNum(-172, -2, leftUp),
        wristWave: leftUp * 2,
        scale: lerpNum(0.88, 0.92, leftUp),
        backView: lerpNum(0.84, 0.14, leftUp),
        curl: lerpNum(0.28, 0.06, leftUp),
        thumbAngle: -20,
        thumbOppose: 0.12,
        spread: lerpNum(2, 6, leftUp),
      };
      base.rightHand = {
        x: lerpNum(rxBase, isMale ? 214 : 208, rightUp),
        y: lerpNum(restHandY, 114, rightUp),
        rotate: lerpNum(172, 2, rightUp),
        wristWave: -rightUp * 2,
        scale: lerpNum(0.88, 0.92, rightUp),
        backView: lerpNum(0.84, 0.14, rightUp),
        curl: lerpNum(0.28, 0.06, rightUp),
        thumbAngle: -20,
        thumbOppose: 0.12,
        spread: lerpNum(2, 6, rightUp),
      };
      base.phaseLabel = leftUp > 0.25 ? 'Braço esquerdo reto' : rightUp > 0.25 ? 'Braço direito reto' : 'Alternando braço';
      break;
    }
  }

  // Soft extra rhythmic breath cue for dynamic exercises
  if (halfWave > 0.99) {
    base.shoulderDropY -= 0.4;
  }

  return base;
}

function smoothstepRange(t: number, a: number, b: number): number {
  const u = clamp01((t - a) / Math.max(0.0001, b - a));
  return u * u * (3 - 2 * u);
}

/**
 * Shared synchronized rest-stretch timeline used by both frontal Face.tsx and lateral SportsSideView.tsx.
 * Cycles gracefully through calm recovery breathing -> interlaced fingers stretched straight forward
 * -> low clasped hands rest so Sofia always recovers naturally with fluid posture changes.
 */
export function getSportsRestStretchBlend(elapsedSec: number): {
  fwdStretch: number;
  lowClasp: number;
  phaseLabel: string;
} {
  const cycleSec = 10.5;
  const p = (((elapsedSec % cycleSec) + cycleSec) % cycleSec) / cycleSec;
  // 0.14..0.54: Interlace fingers and push palms forward to stretch shoulders & upper back
  const fwdIn = smoothstepRange(p, 0.14, 0.26);
  const fwdOut = 1 - smoothstepRange(p, 0.44, 0.56);
  const fwdStretch = p >= 0.14 && p <= 0.56 ? fwdIn * fwdOut : 0;
  // 0.66..0.94: Calm low clasped hands in front of hips while breathing deeply
  const lowIn = smoothstepRange(p, 0.66, 0.74);
  const lowOut = 1 - smoothstepRange(p, 0.86, 0.94);
  const lowClasp = p >= 0.66 && p <= 0.94 ? lowIn * lowOut : 0;
  const phaseLabel =
    fwdStretch > 0.25
      ? 'Dedos entrelaçados · Esticando à frente'
      : lowClasp > 0.25
        ? 'Mãos entrelaçadas · Recuperando'
        : 'Recuperando o fôlego';
  return { fwdStretch, lowClasp, phaseLabel };
}

export function computeSportsRestFrame(
  elapsedSec: number,
  isMale = false
): SportsExerciseFrame {
  const { fwdStretch, lowClasp, phaseLabel } = getSportsRestStretchBlend(elapsedSec);
  const breath = Math.sin(elapsedSec * 2.1);
  const sway = Math.sin(elapsedSec * 0.95);
  const lxBase = isMale ? 62 : 68;
  const rxBase = isMale ? 238 : 232;
  const restHandY = isMale ? 532 : 526;

  // Place wrists apart so the fingers themselves (local y=-22..-44) interlace right across center x=150!
  const lX = lerpNum(lerpNum(lxBase, 118, fwdStretch), 130, lowClasp);
  const rX = lerpNum(lerpNum(rxBase, 182, fwdStretch), 170, lowClasp);
  const lY = lerpNum(lerpNum(restHandY, 318, fwdStretch), 446, lowClasp) - breath * 2.5;
  const rY = lerpNum(lerpNum(restHandY, 326, fwdStretch), 454, lowClasp) - breath * 2.5;
  // Shortest natural wrist arc through bottom-inward (zero backwards spin!):
  // -168 (down) -> -236 (low clasp down-inward) -> -274 (= +86° horizontal inward, palms out, thumbs down)
  const lRot = lerpNum(lerpNum(-168, -274, fwdStretch), -236, lowClasp);
  const rRot = lerpNum(lerpNum(168, 274, fwdStretch), 236, lowClasp);
  const lScale = lerpNum(lerpNum(0.90, 1.22, fwdStretch), 0.96, lowClasp);
  const rScale = lerpNum(lerpNum(0.90, 1.22, fwdStretch), 0.96, lowClasp);
  const backV = lerpNum(lerpNum(0.76, 0.08, fwdStretch), 0.68, lowClasp);
  const curl = lerpNum(lerpNum(0.32, 0.42, fwdStretch), 0.56, lowClasp);
  const spread = lerpNum(lerpNum(2, 7.5, fwdStretch), 5.0, lowClasp);
  const thumbOppose = lerpNum(lerpNum(0.24, 0.62, fwdStretch), 0.48, lowClasp);
  const thumbAngle = lerpNum(lerpNum(-22, -38, fwdStretch), -32, lowClasp);

  return {
    bodyOffsetX: 0,
    bodyOffsetY: fwdStretch * 3.0,
    plantFeet: true,
    shoulderDropY: -breath * 2.2 + fwdStretch * 4.5 + lowClasp * 2.0,
    shoulderShiftX: sway * 2.2 * (1 - fwdStretch * 0.6),
    shoulderTilt: sway * 1.1 * (1 - fwdStretch * 0.7),
    torsoYaw: sway * 2.4 * (1 - fwdStretch * 0.75),
    headPitch: fwdStretch * 6.0 + lowClasp * 1.8 - breath * 1.1,
    headTilt: sway * 0.9,
    headYaw: sway * 1.6 * (1 - fwdStretch * 0.8),
    leftHipShift: 0,
    rightHipShift: 0,
    leftKneeX: -12,
    rightKneeX: 12,
    leftKneeY: 0,
    rightKneeY: 0,
    leftKneeBend: fwdStretch * 0.06,
    rightKneeBend: fwdStretch * 0.06,
    leftAnkleX: -14,
    rightAnkleX: 14,
    leftAnkleY: 0,
    rightAnkleY: 0,
    leftHeelLift: 0,
    rightHeelLift: 0,
    leftFootScaleY: 1,
    rightFootScaleY: 1,
    leftHand: {
      x: lX,
      y: lY,
      rotate: lRot,
      wristWave: fwdStretch * 2,
      scale: lScale,
      backView: backV,
      curl,
      thumbAngle,
      thumbOppose,
      spread,
    },
    rightHand: {
      x: rX,
      y: rY,
      rotate: rRot,
      wristWave: -fwdStretch * 2,
      scale: rScale,
      backView: backV,
      curl,
      thumbAngle,
      thumbOppose,
      spread,
    },
    repPhase: (elapsedSec % 10.5) / 10.5,
    phaseLabel,
  };
}

/**
 * Shared Body Proportion calibration so BOTH Front (Face.tsx) and Side (SportsSideView.tsx)
 * hit true ~1:7.3–1:7.5 adult human proportions at 100% Real, and match the classic ~1:5.0–1:5.2
 * stylized toon proportion at 0% Toon.
 */
export const REAL_FRONT_HEAD_SCALE = 0.64; // ~1:7.3 adult head-to-body ratio in Face.tsx
export const TOON_FRONT_HEAD_SCALE = 1.0;  // ~1:5.0 classic stylized toon ratio in Face.tsx
export const REAL_SIDE_HEAD_SCALE = 1.06;  // balanced adult side head proportion (with sideScale = 1.09)
export const TOON_SIDE_HEAD_SCALE = 1.50;  // balanced stylized toon side head (with sideScale = 1.09)

export function headScaleToRealism(headScale?: number): number {
  const hs = typeof headScale === 'number' && Number.isFinite(headScale) ? headScale : TOON_FRONT_HEAD_SCALE;
  const t = (TOON_FRONT_HEAD_SCALE - hs) / (TOON_FRONT_HEAD_SCALE - REAL_FRONT_HEAD_SCALE);
  return Math.max(0, Math.min(1, t));
}

export function realismToHeadScale(realism: number): number {
  const r = Math.max(0, Math.min(1, realism));
  return Number((TOON_FRONT_HEAD_SCALE - r * (TOON_FRONT_HEAD_SCALE - REAL_FRONT_HEAD_SCALE)).toFixed(3));
}

export function headScaleToSideHeadScale(headScale?: number): number {
  const r = headScaleToRealism(headScale);
  return TOON_SIDE_HEAD_SCALE - r * (TOON_SIDE_HEAD_SCALE - REAL_SIDE_HEAD_SCALE);
}

export interface SportsSetState {
  phase: 'awaiting-level' | 'prep' | 'active' | 'rest';
  setNumber: number;
  totalSets: number;
  repNumber?: number;
  targetReps?: number;
  nextExerciseName?: string | null;
}

/**
 * Shared normalized workout intensity (0.26 calm -> 1.0 high exertion/recovery breathing)
 * used by both frontal Face and lateral SportsSideView to drive breathing depth, cadence,
 * mouth breathing mimetization, and subtle leg/weight balance micro-movements.
 */
export function getSportsIntensity(
  level: FitnessLevel = 'iniciante',
  exerciseId?: SportsExerciseId | null,
  phase: 'awaiting-level' | 'prep' | 'active' | 'rest' = 'prep',
  setNumber = 1,
  repNumber = 1
): number {
  if (phase === 'awaiting-level') return 0.26;
  const ex = exerciseId ? SPORTS_EXERCISE_MAP[exerciseId] : null;
  const baseByCat =
    ex?.category === 'cardio'
      ? 0.86
      : ex?.category === 'luta'
        ? 0.78
        : ex?.category === 'forca'
          ? ex.usesDumbbells
            ? 0.74
            : 0.64
          : 0.36;
  const levelMult = level === 'iniciante' ? 0.85 : level === 'intermediario' ? 1.0 : 1.18;
  const fatigueBoost = Math.min(0.22, Math.max(0, setNumber - 1) * 0.08 + Math.max(0, repNumber - 1) * 0.03);
  if (phase === 'prep') {
    return Math.max(0.30, Math.min(0.58, (baseByCat * 0.48 + 0.14) * levelMult));
  }
  if (phase === 'rest') {
    // Elevated post-set recovery breathing — stays clearly visible right after cardio/strength sets!
    return Math.max(0.46, Math.min(0.95, (baseByCat * 0.88 + fatigueBoost * 0.9) * levelMult));
  }
  return Math.max(0.34, Math.min(1.0, (baseByCat + fatigueBoost) * levelMult));
}

export function buildSportsTrainerPrompt(
  cfg?: SportsTrainerConfig,
  resolvedExerciseId?: SportsExerciseId | null,
  setState?: SportsSetState | null
): string {
  const level: FitnessLevel = cfg?.level ?? 'iniciante';
  const goal: SportsGoal = cfg?.goal ?? 'condicionamento';
  const plan = buildWorkoutPlan(level, goal);
  const candidateId =
    cfg?.activeExercise === 'rest'
      ? null
      : resolvedExerciseId && resolvedExerciseId in SPORTS_EXERCISE_MAP
        ? resolvedExerciseId
        : cfg?.activeExercise && cfg.activeExercise !== 'auto' && cfg.activeExercise in SPORTS_EXERCISE_MAP
          ? (cfg.activeExercise as SportsExerciseId)
          : plan.exercises[0]?.exercise.id ?? 'jumping-jacks';
  const active = candidateId ? SPORTS_EXERCISE_MAP[candidateId] : null;

  const listText = plan.exercises
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.exercise.name}: ${item.prescription} (descanso ${item.rest}) — ${item.exercise.shortCue}`
    )
    .join('\n');

  const activeWeight = active ? getExerciseWeightLabel(active.id, level) : null;
  const setLabel = setState
    ? `Série ${setState.setNumber} de ${setState.totalSets}${
        setState.phase === 'active' && setState.repNumber
          ? ` (repetição ${setState.repNumber}${setState.targetReps ? ` de ${setState.targetReps}` : ''})`
          : ''
      }`
    : null;
  const intensity = getSportsIntensity(level, active?.id ?? null, setState?.phase ?? 'prep', setState?.setNumber ?? 1, setState?.repNumber ?? 1);
  const breathCue =
    intensity >= 0.72
      ? 'Respiração bem ativa e audível: inspire firme pelo nariz e solte forte pela boca.'
      : intensity >= 0.50
        ? 'Respiração compassada: inspire na preparação e solte o ar no esforço.'
        : 'Respiração tranquila e profunda, expandindo bem o tórax.';
  const activeDesc = active
    ? setState?.phase === 'awaiting-level'
      ? `MOMENTO ATUAL NA TELA: INÍCIO DO TREINO em posição de descanso. Cumprimente de forma animada e PERGUNTE qual é o nível de treino do aluno hoje: Iniciante, Intermediário ou Avançado. Aguarde a escolha do nível para iniciar!`
      : setState?.phase === 'prep'
        ? [
            `MOMENTO ATUAL NA TELA: Posição de descanso/preparação antes de começar "${active.name}"${activeWeight ? ` (halteres de ${activeWeight})` : ''}.`,
            setLabel ? `Próxima série: ${setLabel}.` : '',
            `EXPLIQUE SEMPRE DE FORMA COMPLETA SEM PRESSA: diga o nome do exercício ("${active.name}"), a mecânica do movimento (${active.shortCue}), o posicionamento do corpo (${active.postureTips.join(' ')}), a respiração (${breathCue}) e anuncie que vamos começar a ${setLabel ?? 'série'}.`,
          ]
            .filter(Boolean)
            .join(' ')
        : setState?.phase === 'rest'
          ? [
              `MOMENTO ATUAL NA TELA: Descanso ativo e recuperação respiratória entre séries (em pé, braços relaxados, respirando mais forte após o esforço).`,
              breathCue,
              setState.nextExerciseName ? `A seguir: ${setState.nextExerciseName}.` : '',
              setLabel ? `Próxima: ${setLabel}.` : '',
            ]
              .filter(Boolean)
              .join(' ')
          : [
              `EXERCÍCIO EXECUTADO AGORA NA TELA: ${active.name}${activeWeight ? ` (com halteres de ${activeWeight})` : ' (peso corporal)'}.`,
              setLabel ? `CONTAGEM ATUAL: ${setLabel}.` : '',
              cfg?.activeExercise === 'auto'
                ? `(Programa guiado automático — seguindo a ordem do plano)`
                : '',
              `Prescrição: ${active.repsByLevel[level]} | Descanso: ${active.restByLevel[level]}.`,
              `Como executar (mecânica e postura exatas): ${active.shortCue}. ${active.postureTips.join(' ')}`,
              breathCue,
            ]
              .filter(Boolean)
              .join(' ')
    : `MOMENTO ATUAL NA TELA: Descanso ativo e recuperação respiratória (não está executando exercício de força agora). ${breathCue}`;

  return [
    `MODO PERSONAL TRAINER / ESPORTIVO ATIVO!`,
    `Nível atual selecionado do aluno: ${plan.levelLabel.toUpperCase()} | Objetivo: ${plan.goalLabel} | Duração sugerida: ${plan.durationLabel}.`,
    activeDesc,
    `REGRA CRÍTICA DE INÍCIO, EXPLICAÇÃO COMPLETA E CONTAGEM:`,
    `1) Ao iniciar o treino pela primeira vez, sempre pergunte o nível (Iniciante, Intermediário ou Avançado) antes de executar qualquer exercício.`,
    `2) Antes de iniciar cada exercício, diga claramente QUAL exercício será executado e explique de forma objetiva em 1 a 2 frases curtas a mecânica do movimento e o posicionamento corporal (pés, joelhos, coluna e respiração).`,
    `3) Durante a execução, conte CADA repetição claramente em voz alta (1, 2, 3, 4...) seguindo o comando de sincronia da tela e organize claramente o número da série (ex.: Série 1 de 3, descanso, Série 2 de 3).`,
    `4) Quando falar do exercício atual, cite APENAS "${active ? active.name : 'Descanso Ativo'}"${setLabel ? ` e a ${setLabel}` : ''}. Nunca misture com outro exercício!`,
    `Plano recomendado para este nível:\n${listText}`,
    `Instrução de coaching: seja energizante, didática e organizada, adaptando repetições, cadência e descanso ao nível escolhido.`,
  ].join('\n');
}

function normalizeSportsText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Detecta nível de treino em frases naturais em português (voz do aluno). */
export function detectSportsLevelFromText(text: string): FitnessLevel | null {
  const n = normalizeSportsText(text);
  if (!n) return null;
  if (
    n.includes('avancad') ||
    n.includes('dificil') ||
    n.includes('pesad') ||
    n.includes('intens') ||
    n.includes('nivel 3') ||
    n.includes('nivel tres') ||
    n.includes('experiente')
  ) {
    return 'avancado';
  }
  if (
    n.includes('intermediar') ||
    n.includes('intermedio') ||
    n.includes('moderad') ||
    n.includes('medio') ||
    n.includes('mais ou menos') ||
    n.includes('nivel 2') ||
    n.includes('nivel dois')
  ) {
    return 'intermediario';
  }
  if (
    n.includes('iniciant') ||
    n.includes('basico') ||
    n.includes('facil') ||
    n.includes('leve') ||
    n.includes('comecando') ||
    n.includes('novat') ||
    n.includes('nivel 1') ||
    n.includes('nivel um') ||
    n.includes('tanto faz') ||
    n.includes('qualquer um') ||
    n.includes('pode comecar') ||
    n.includes('vamos comecar') ||
    n.includes('bora comecar')
  ) {
    return 'iniciante';
  }
  return null;
}

const SPORTS_EXERCISE_PATTERNS: Array<{ id: SportsExerciseId; patterns: string[] }> = [
  // Longer / more specific phrases MUST come first so "agachamento com halteres" beats "agachamento"
  {
    id: 'dumbbell-squat',
    patterns: [
      'agachamento com halter',
      'agachamento com alter',
      'agachamento com peso',
      'agachamento com carga',
      'agach com peso',
    ],
  },
  {
    id: 'shoulder-rolls',
    patterns: [
      'rotacao de ombro',
      'rotacoes de ombro',
      'giro de ombro',
      'giros de ombro',
      'circulo com os ombros',
      'circulos com os ombros',
      'aquecimento de ombro',
      'aquec ombros',
      'soltura de ombro',
    ],
  },
  {
    id: 'trunk-twist',
    patterns: [
      'torcao de tronco',
      'rotacao de tronco',
      'giro de tronco',
      'girar o tronco',
      'gire o tronco',
    ],
  },
  {
    id: 'side-stretch',
    patterns: [
      'alongamento vertical',
      'alongamento lateral',
      'alongamento de braco',
      'alongar os bracos',
      'along bracos',
      'inclinacao lateral',
    ],
  },
  {
    id: 'overhead-press',
    patterns: [
      'desenvolvimento de ombro',
      'desenvolvimento',
      'desenv ombros',
      'press de ombro',
      'empurrar acima da cabeca',
    ],
  },
  {
    id: 'lateral-raise',
    patterns: ['elevacao lateral', 'elev lateral', 'abertura lateral'],
  },
  {
    id: 'front-raise',
    patterns: ['elevacao frontal', 'elev frontal'],
  },
  {
    id: 'bicep-curl',
    patterns: ['rosca biceps', 'rosca alternada', 'rosca com halter', 'rosca direta', 'rosca', 'biceps'],
  },
  {
    id: 'calf-raise',
    patterns: ['elevacao de panturrilha', 'panturrilha'],
  },
  {
    id: 'jumping-jacks',
    patterns: ['polichinelo', 'poli chinelo', 'jumping jack'],
  },
  {
    id: 'high-knees',
    patterns: ['corrida parada', 'corrida estacionaria', 'corrida no lugar', 'joelhos altos', 'joelho alto'],
  },
  {
    id: 'boxing-guard',
    patterns: ['guarda de boxe', 'boxe', 'jab', 'soco', 'socos', 'luta'],
  },
  {
    id: 'lunge',
    patterns: ['afundo', 'avanco alternado', 'avanco', 'passada'],
  },
  {
    id: 'squat',
    patterns: ['agachamento livre', 'agachamento', 'agachar'],
  },
];

/** Detecta qual exercício do repertório foi citado na fala (aluno ou Sofia). */
export function detectSportsExerciseFromText(text: string): SportsExerciseId | null {
  const n = normalizeSportsText(text);
  if (!n) return null;
  let bestId: SportsExerciseId | null = null;
  let bestIdx = -1;
  // Find the MOST RECENT exercise mentioned in the text (preferring specific longer patterns at the same position)
  for (const entry of SPORTS_EXERCISE_PATTERNS) {
    for (const pat of entry.patterns) {
      const idx = n.lastIndexOf(pat);
      if (idx > bestIdx) {
        bestIdx = idx;
        bestId = entry.id;
      }
    }
  }
  return bestId;
}

/** Retorna verdadeiro quando o texto apenas menciona um exercício futuro ("próximo", "a seguir", "depois"). */
export function isFutureExerciseCue(text: string): boolean {
  const n = normalizeSportsText(text);
  return (
    n.includes('proximo exercicio') ||
    n.includes('a seguir') ||
    n.includes('depois vamos') ||
    n.includes('depois faremos') ||
    n.includes('proxima serie') ||
    n.includes('descanso ativo')
  );
}

