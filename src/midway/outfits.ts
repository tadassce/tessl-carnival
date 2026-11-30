import { palette } from './palette';
import type { VisitorKind } from './world';

/**
 * What everyone on the midway wears. Plain data, so Vitest can check that
 * nobody turns up in the same winter outfit as anyone else.
 */

export type HatKind = 'beanie' | 'earmuffs' | 'fur-hat' | 'cap' | 'santa' | 'elf';

export interface Look {
  skin: string;
  hair: string;
  coat: string;
  /** Fluffy trim on the coat's hem, cuffs and front. */
  trim?: string;
  pants: string;
  boots: string;
  mittens: string;
  hat?: { kind: HatKind; color: string };
  scarf?: string;
  belt?: boolean;
  beard?: boolean;
  pointyEars?: boolean;
  /** How big they're drawn: elves are small. */
  scale?: number;
}

/** Hats the visitors take turns with. */
const VISITOR_HATS: HatKind[] = ['beanie', 'earmuffs', 'fur-hat'];

/** A visitor's outfit. Every `n` below `palette.coats.length` gets a different coat. */
export function visitorLook(n: number): Look {
  const woolly = (i: number) => palette.woollies[i % palette.woollies.length];
  return {
    skin: palette.skins[n % palette.skins.length],
    hair: palette.hairs[(n * 3 + 1) % palette.hairs.length],
    coat: palette.coats[n % palette.coats.length],
    trim: n % 2 === 0 ? palette.snow : undefined,
    pants: palette.pants[n % palette.pants.length],
    boots: palette.boots[n % palette.boots.length],
    mittens: woolly(n * 2 + 1),
    hat: { kind: VISITOR_HATS[n % VISITOR_HATS.length], color: woolly(n) },
    scarf: n % 3 === 1 ? undefined : woolly(n * 5 + 2),
  };
}

export const PLAYER_LOOK: Look = {
  skin: palette.skins[0],
  hair: palette.hairs[2],
  coat: palette.purple,
  trim: palette.cream,
  pants: palette.pants[0],
  boots: palette.boots[0],
  mittens: palette.gold,
  hat: { kind: 'earmuffs', color: palette.gold },
  scarf: palette.woollies[2],
};

export const SANTA_LOOK: Look = {
  skin: palette.skins[4],
  hair: palette.snow,
  coat: palette.red,
  trim: palette.snow,
  pants: palette.red,
  boots: palette.coal,
  mittens: palette.coal,
  hat: { kind: 'santa', color: palette.red },
  belt: true,
  beard: true,
};

/** An elf's outfit: green or red, with a hat in the other colour. Seven elves, seven looks. */
export function elfLook(n: number): Look {
  const green = n % 2 === 0;
  return {
    skin: palette.skins[n % palette.skins.length],
    hair: palette.hairs[n % palette.hairs.length],
    coat: green ? palette.hedge : palette.red,
    trim: green ? palette.red : palette.hedgeLight,
    pants: green ? palette.red : palette.hedge,
    boots: palette.woodDark,
    mittens: palette.gold,
    hat: { kind: 'elf', color: green ? palette.red : palette.hedge },
    belt: true,
    pointyEars: true,
    scale: 0.75,
  };
}

/** The outfit for anyone strolling the midway. */
export function lookFor(walker: { kind: VisitorKind; look: number }): Look {
  if (walker.kind === 'santa') return SANTA_LOOK;
  if (walker.kind === 'elf') return elfLook(walker.look);
  return visitorLook(walker.look);
}
