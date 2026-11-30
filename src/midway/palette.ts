import { theme } from '../carnival';

const { colors } = theme;

/**
 * The midway map's winter palette. Tent reds, creams and golds come from the
 * carnival theme; the sky, snow, paths and other scenery shades only the map
 * uses live here. The ground keeps its grass and hedge names, but it's all
 * under snow now, and the paths have frozen into ice.
 */
export const palette = {
  sky: '#a9cbe6',
  skyHigh: '#6e9cc9',
  /** The sky's colour bands, from high overhead down to the horizon. */
  skyBands: ['#6e9cc9', '#7eaad3', '#8db7dc', '#9bc2e1', '#a9cbe6'],
  cloud: '#eef3f8',
  cloudShade: '#cdd9e5',
  haze: '#dbe7f1',

  grass: '#e8f0f7',
  grassDark: '#c4d5e6',
  grassEdge: '#b3c7da',
  grassLight: '#f6faff',
  path: '#c6e8f6',
  /** The marks skates leave scratched into the frozen paths. */
  pathShade: '#9fd0e6',
  /** Where the light catches the ice. */
  pathGlint: '#f2fbff',
  hedge: '#2f7a4f',
  hedgeDark: '#22603d',
  hedgeLight: '#3f9562',
  shadow: 'rgba(60, 90, 130, 0.22)',

  snow: '#ffffff',
  snowShade: '#dce8f3',
  snowDeep: '#bfd2e4',
  ice: '#bde6f7',
  iceShade: '#8ccbe6',
  carrot: '#f08a24',
  coal: '#2b2b33',

  red: colors.stripeA,
  redShade: '#b8283a',
  cream: colors.stripeB,
  creamShade: '#e3d9c2',
  gold: colors.accent,
  goldShade: '#e0a91c',
  blue: '#2b8ccc',
  blueShade: '#1f6aa0',
  sky2: colors.water,
  pink: '#f59ac0',
  pinkShade: '#e076a4',
  purple: '#c084fc',
  wood: colors.wood,
  woodDark: '#6b4429',
  woodLight: '#b7834f',
  board: '#c8955b',
  metal: '#e9e4f2',
  metalShade: '#b9b0cc',
  ink: colors.background,
  opening: '#4a2a28',
  closed: '#a99cc4',
  closedShade: '#8a7daa',
  white: '#ffffff',

  skins: ['#f1c27d', '#c68642', '#8d5524', '#e0ac69', '#ffdbac'],
  hairs: ['#3b2219', '#1b1035', '#a55728', '#e6c35c', '#6b4429'],
  /** Winter coats, one for each visitor, so no two of them dress alike. */
  coats: [
    colors.water,
    '#2f7a4f',
    '#b48ee0',
    colors.danger,
    '#2b8ccc',
    colors.stripeB,
    colors.accent,
    '#f59ac0',
    '#5b6b8c',
  ],
  pants: ['#2d3a6b', '#3b2a4f', '#5a4a3a'],
  boots: ['#4a2f20', '#2b2b33', '#7a2e2e'],
  /** Woolly hats and scarves, so nobody on the midway gets cold. */
  woollies: [colors.stripeA, colors.accent, '#2f7a4f', '#2b8ccc', '#f59ac0', colors.stripeB],
  bunting: [colors.stripeA, colors.stripeB, '#2f7a4f', '#bde6f7'],
  balloons: [colors.stripeA, colors.accent, '#2b8ccc', colors.water, '#f59ac0'],
} as const;
