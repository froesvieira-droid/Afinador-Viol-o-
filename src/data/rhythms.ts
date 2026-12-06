import { BeatAccent, SubdivisionOption } from '../audio/metronomeEngine';

export type StrumStroke = 'down-roll' | 'down-bass' | 'down' | 'up' | 'mute' | 'rest';

export interface RhythmPreset {
  id: string;
  name: string;
  timeSignatureId: string;
  subdivision: SubdivisionOption;
  defaultBpm: number;
  description: string;
  strokes: StrumStroke[];
  syllables?: string[];
}

export const RHYTHM_PRESETS: RhythmPreset[] = [
  {
    id: 'livre',
    name: 'Livre',
    timeSignatureId: '4/4',
    subdivision: 1,
    defaultBpm: 100,
    description: 'Metrônomo tradicional com acentuação manual por tempo.',
    strokes: [],
  },
  {
    id: 'guarania',
    name: 'Guarânia',
    timeSignatureId: '6/8',
    subdivision: 1,
    defaultBpm: 156,
    description: 'Padrão ROM · Dim · Dom · Dim · Dom em 6/8 (rasqueado longo descendo no 1–2, seguido de ↑ ↓ ↑ ↓).',
    strokes: ['down-roll', 'rest', 'up', 'down', 'up', 'down'],
    syllables: ['ROM', '', 'Dim', 'Dom', 'Dim', 'Dom'],
  },
  {
    id: 'guarania-5',
    name: 'Guarânia 5×',
    timeSignatureId: '6/8',
    subdivision: 1,
    defaultBpm: 152,
    description: 'Variação contínua com 5 toques: ↓, ↓, ↑, ↓, ↑ e pausa no tempo 6.',
    strokes: ['down-bass', 'down', 'up', 'down', 'up', 'rest'],
  },
  {
    id: 'valsa',
    name: 'Valsa',
    timeSignatureId: '3/4',
    subdivision: 1,
    defaultBpm: 112,
    description: 'Compasso ternário clássico: baixo forte no 1 e dois toques suaves.',
    strokes: ['down-bass', 'down', 'down'],
  },
  {
    id: 'balada',
    name: 'Balada',
    timeSignatureId: '4/4',
    subdivision: 2,
    defaultBpm: 88,
    description: 'Batida pop/folk em 4/4 com subdivisão em colcheias.',
    strokes: ['down-bass', 'rest', 'down', 'up', 'rest', 'up', 'down', 'up'],
  },
];

export function strokesToAccents(strokes: StrumStroke[], beats: number, subdivision: number): BeatAccent[] {
  if (strokes.length === 0) {
    return Array.from({ length: beats }, (_, i) => (i === 0 ? 'accent' : 'normal'));
  }
  return Array.from({ length: beats }, (_, beatIdx) => {
    const firstStroke = strokes[beatIdx * subdivision];
    if (firstStroke === 'down-roll' || firstStroke === 'down-bass') return 'accent';
    if (firstStroke === 'rest') return 'mute';
    return 'normal';
  });
}

export function cycleStrumStroke(current: StrumStroke): StrumStroke {
  const order: StrumStroke[] = ['down-roll', 'down-bass', 'down', 'up', 'mute', 'rest'];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}
