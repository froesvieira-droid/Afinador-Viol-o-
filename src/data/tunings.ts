export type TuningCategory = 'Padrão' | 'Drop' | 'Abertas' | 'Alternativas' | 'Personalizada';

export interface StringSpec {
  /** 1 = E4 (mais aguda), 6 = E2 (mais grave) */
  stringNumber: 6 | 5 | 4 | 3 | 2 | 1;
  /** MIDI note number (A4 = 69) */
  midi: number;
}

export interface TuningPreset {
  id: string;
  name: string;
  shortLabel: string;
  category: TuningCategory;
  description: string;
  /** Ordered from 6th string (thickest/lowest) to 1st string (thinnest/highest) */
  midis: [number, number, number, number, number, number];
}

export const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export const NOTE_NAMES_LATIN = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'] as const;

export const TUNING_PRESETS: TuningPreset[] = [
  {
    id: 'standard',
    name: 'Afinação Padrão (Mi)',
    shortLabel: 'E A D G B E',
    category: 'Padrão',
    description: 'Afinação clássica de violão 6 cordas para MPB, Bossa Nova, Pop e Rock.',
    midis: [40, 45, 50, 55, 59, 64], // E2 A2 D3 G3 B3 E4
  },
  {
    id: 'half-step-down',
    name: 'Meio Tom Abaixo (Eb)',
    shortLabel: 'D# G# C# F# A# D#',
    category: 'Padrão',
    description: 'Todas as cordas meio tom abaixo. Timbre mais encorpado e tensão suave.',
    midis: [39, 44, 49, 54, 58, 63],
  },
  {
    id: 'whole-step-down',
    name: 'Um Tom Abaixo (D Standard)',
    shortLabel: 'D G C F A D',
    category: 'Padrão',
    description: 'Todas as cordas um tom abaixo para vozes graves e ressonância profunda.',
    midis: [38, 43, 48, 53, 57, 62],
  },
  {
    id: 'drop-d',
    name: 'Drop D (Ré Baixo)',
    shortLabel: 'D A D G B E',
    category: 'Drop',
    description: '6ª corda reduzida para Ré (D2). Power chords com um dedo e graves marcantes.',
    midis: [38, 45, 50, 55, 59, 64],
  },
  {
    id: 'double-drop-d',
    name: 'Double Drop D',
    shortLabel: 'D A D G B D',
    category: 'Drop',
    description: '1ª e 6ª cordas em Ré. Muito usada em folk acústico e fingerstyle.',
    midis: [38, 45, 50, 55, 59, 62],
  },
  {
    id: 'drop-c',
    name: 'Drop C',
    shortLabel: 'C G C F A D',
    category: 'Drop',
    description: 'Um tom abaixo com a 6ª corda em Dó (C2). Peso grave acentuado.',
    midis: [36, 43, 48, 53, 57, 62],
  },
  {
    id: 'drop-csharp',
    name: 'Drop C# (Db)',
    shortLabel: 'C# G# C# F# A# D#',
    category: 'Drop',
    description: 'Meio tom abaixo com a 6ª corda em Dó sustenido.',
    midis: [37, 44, 49, 54, 58, 63],
  },
  {
    id: 'open-g',
    name: 'Open G (Sol Aberto)',
    shortLabel: 'D G D G B D',
    category: 'Abertas',
    description: 'Acorde de Sol maior solto. Ideal para blues, slide e viola caipira adaptada.',
    midis: [38, 43, 50, 55, 59, 62],
  },
  {
    id: 'open-d',
    name: 'Open D (Ré Aberto)',
    shortLabel: 'D A D F# A D',
    category: 'Abertas',
    description: 'Acorde de Ré maior ao tocar todas as cordas soltas. Sonoridade rica para slide.',
    midis: [38, 45, 50, 54, 57, 62],
  },
  {
    id: 'open-e',
    name: 'Open E (Mi Aberto)',
    shortLabel: 'E B E G# B E',
    category: 'Abertas',
    description: 'Acorde de Mi maior aberto com brilho agudo para bottleneck e fingerpicking.',
    midis: [40, 47, 52, 56, 59, 64],
  },
  {
    id: 'open-c',
    name: 'Open C (Dó Aberto)',
    shortLabel: 'C G C G C E',
    category: 'Abertas',
    description: 'Acorde de Dó maior com ampla extensão harmônica entre graves e agudos.',
    midis: [36, 43, 48, 55, 60, 64],
  },
  {
    id: 'open-a',
    name: 'Open A (Lá Aberto)',
    shortLabel: 'E A E A C# E',
    category: 'Abertas',
    description: 'Acorde de Lá maior aberto, excelente para blues acústico tradicional.',
    midis: [40, 45, 52, 57, 61, 64],
  },
  {
    id: 'dadgad',
    name: 'DADGAD (Celta / Folk)',
    shortLabel: 'D A D G A D',
    category: 'Alternativas',
    description: 'Afinação modal Dsus4 consagrada no violão folk, celta e fingerstyle moderno.',
    midis: [38, 45, 50, 55, 57, 62],
  },
  {
    id: 'dadf-sharp-ad-minus',
    name: 'DADEAD (Modal)',
    shortLabel: 'D A D E A D',
    category: 'Alternativas',
    description: 'Variação modal atmosférica com segunda suspensa entre a 3ª e 4ª cordas.',
    midis: [38, 45, 50, 52, 57, 62],
  },
  {
    id: 'orkney',
    name: 'Orkney (C G D G C D)',
    shortLabel: 'C G D G C D',
    category: 'Alternativas',
    description: 'Intervalos de quintas e quartas abertos para arranjos contrapontísticos.',
    midis: [36, 43, 50, 55, 60, 62],
  },
  {
    id: 'nashville',
    name: 'Nashville (High Strung)',
    shortLabel: 'E4 A4 D4 G4 B3 E4',
    category: 'Alternativas',
    description: '4 cordas graves uma oitava acima para efeito cintilante semelhante a 12 cordas.',
    midis: [52, 57, 62, 67, 59, 64],
  },
];

export function midiToFreq(midi: number, a4Hz = 440): number {
  return a4Hz * Math.pow(2, (midi - 69) / 12);
}

export function freqToMidiFloat(freq: number, a4Hz = 440): number {
  return 69 + 12 * Math.log2(freq / a4Hz);
}

export function midiToNoteInfo(midi: number): {
  note: string;
  latinName: string;
  octave: number;
  label: string;
} {
  const rounded = Math.round(midi);
  const noteIndex = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  const note = NOTE_NAMES_SHARP[noteIndex];
  const latinName = NOTE_NAMES_LATIN[noteIndex];
  return {
    note,
    latinName,
    octave,
    label: `${note}${octave}`,
  };
}

export function centsOffFromFreq(detectedFreq: number, targetFreq: number): number {
  return 1200 * Math.log2(detectedFreq / targetFreq);
}
