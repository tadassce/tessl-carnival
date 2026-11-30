import { describe, expect, it } from 'vitest';
import { elfLook, lookFor, PLAYER_LOOK, SANTA_LOOK, visitorLook } from './outfits';

const outfit = (look: object) => JSON.stringify(look);

describe('outfits', () => {
  it('dresses every visitor, Santa, every elf and the player differently', () => {
    const looks = [
      ...Array.from({ length: 9 }, (_, n) => visitorLook(n)),
      ...Array.from({ length: 7 }, (_, n) => elfLook(n)),
      SANTA_LOOK,
      PLAYER_LOOK,
    ];
    expect(new Set(looks.map(outfit)).size).toBe(looks.length);
  });

  it('wraps every visitor up for winter', () => {
    for (let n = 0; n < 9; n++) {
      const look = visitorLook(n);
      expect(look.hat).toBeDefined();
      expect(look.mittens).toBeTruthy();
      expect(look.boots).toBeTruthy();
    }
  });

  it('gives Santa his beard and hat, and the elves pointy hats', () => {
    expect(lookFor({ kind: 'santa', look: 0 })).toMatchObject({
      beard: true,
      hat: { kind: 'santa' },
    });
    for (let n = 0; n < 7; n++) {
      expect(lookFor({ kind: 'elf', look: n })).toMatchObject({
        pointyEars: true,
        hat: { kind: 'elf' },
      });
    }
    expect(lookFor({ kind: 'visitor', look: 3 })).toEqual(visitorLook(3));
  });
});
