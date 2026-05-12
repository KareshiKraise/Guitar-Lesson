/**
 * CAGED shape catalog.
 *
 * The CAGED system says: every major triad is playable as one of five
 * movable shapes named after the open-position chords C / A / G / E / D.
 * Each shape covers a discrete *region* of the neck; the five shapes,
 * cycled in the order C → A → G → E → D, tile the entire fretboard.
 *
 * This module is the canonical source of CAGED data. It owns NOTHING about
 * tuning or audio — it expresses each shape as a list of cells relative to
 * a movable *anchor*, plus an explanation of how that geometry maps to the
 * underlying triad. The bridge between this and the guitar (anchor fret for
 * a given root, etc.) lives in `caged/geometry.ts`.
 *
 * Why interval roles, not note names: the shape is the same in every key.
 * Each cell records which chord tone it carries (root, major third, perfect
 * fifth). The renderer transposes by anchor fret without ever knowing the
 * concrete pitch.
 */

/** Chord-tone role of a single cell within a CAGED shape. */
export type CagedRole = 'R' | '3' | '5';

/** Identifier of one of the five canonical shapes. */
export type CagedShapeId = 'C' | 'A' | 'G' | 'E' | 'D';

/** One note within a shape, expressed relative to the shape's anchor fret. */
export interface CagedCell {
  /** 0 = low E string, 5 = high E string. */
  stringIdx: number;
  /** Frets above (positive) or below (negative) the shape's anchor fret. */
  fretOffset: number;
  /** Chord-tone role this cell carries. */
  role: CagedRole;
  /**
   * True if this cell is the *primary* anchor root — the root the shape is
   * named for and from which transposition is measured. Exactly one cell per
   * shape carries this flag.
   */
  isAnchor?: boolean;
}

/**
 * Movable CAGED shape definition. Independent of root, tuning, and key —
 * combine with a root pitch class to get concrete fret positions.
 */
export interface CagedShape {
  id: CagedShapeId;
  /** Human-readable name, e.g. "E Shape". */
  name: string;
  /** The string the primary anchor root sits on (0 = low E, 5 = high E). */
  anchorStringIdx: number;
  /** Cells composing the shape. */
  cells: CagedCell[];
  /**
   * Identity of the shape that overlaps with this one's high (toward bridge)
   * boundary. Cycling next → next yields the canonical CAGED order.
   */
  nextShape: CagedShapeId;
  /**
   * Fret distance from this shape's anchor to the next shape's anchor for the
   * same root. e.g. the C-shape's anchor at fret 3 for root C is followed by
   * the A-shape's anchor at fret 15 (12 frets later). For mid-cycle shapes
   * (A → G, G → E, E → D, D → C) the offset is much smaller — the shapes
   * share frets, which is exactly what CAGED's "connection" idea is.
   */
  nextAnchorOffset: number;

  // ── Pedagogy ────────────────────────────────────────────────────────────
  description: string;
  derivation: string;
  /** One-line tagline: where the roots live, how the shape feels under the hand. */
  rootSummary: string;
  /** How this shape connects to the next one in the cycle. */
  connectionHint: string;
}

// ── Cell helpers ──────────────────────────────────────────────────────────
// Keep cell construction terse so the shape tables read as data.

const cell = (s: number, f: number, r: CagedRole, isAnchor = false): CagedCell =>
  isAnchor ? { stringIdx: s, fretOffset: f, role: r, isAnchor: true }
           : { stringIdx: s, fretOffset: f, role: r };

// Offsets are relative to each shape's anchor fret. The anchor is the
// position of the named root (e.g. for the E-shape, the low-E-string root).
// The offsets reproduce the open-position chord verbatim — barring or moving
// the shape up the neck just shifts the anchor.

const C_SHAPE: CagedShape = {
  id: 'C',
  name: 'C Shape',
  // Open C major = x32010, anchored on the A-string root at fret 3.
  anchorStringIdx: 1,
  cells: [
    cell(1, 0, 'R', true),  // A-string root (e.g. C at fret 3)
    cell(2, -1, '3'),       // D-string major 3 (E at fret 2 when anchor=3)
    cell(3, -3, '5'),       // G-string fifth (G at fret 0 when anchor=3)
    cell(4, -2, 'R'),       // B-string octave root (C at fret 1)
    cell(5, -3, '3'),       // High-E major 3 (E at fret 0)
  ],
  nextShape: 'A',
  nextAnchorOffset: 12, // C-shape root → next A-shape root is 12 frets up (same string).
  description:
    'Open C major with the root anchored on the A-string. The shape stretches across all five non-bass strings and works beautifully in the lower frets — the open form everyone learns first.',
  derivation:
    'Take the C major triad (C–E–G) and place each tone on the nearest string. The A-string fret-3 root, D-string fret-2 major 3, and G-string open 5 form the lower triad; the B-string fret-1 octave and high-E open 3 double the upper voices.',
  rootSummary: 'Roots on the A and B strings. The B-string root is two frets toward the nut from the A-string root.',
  connectionHint:
    'The C-shape lives just below an A-shape rooted on the same A-string note 12 frets up. More practically: the C-shape\'s upper-octave root (B-string) sits exactly where the next A-shape\'s lower-octave root (B-string) of the *neighbor* root note begins.',
};

const A_SHAPE: CagedShape = {
  id: 'A',
  name: 'A Shape',
  // Open A major = x02220, anchored on the A-string root.
  anchorStringIdx: 1,
  cells: [
    cell(1, 0, 'R', true),
    cell(2, 2, '5'),
    cell(3, 2, 'R'),  // octave root on G-string
    cell(4, 2, '3'),
    cell(5, 0, '5'),
  ],
  nextShape: 'G',
  nextAnchorOffset: 2, // A-shape root at fret n → G-shape root at fret n+2 on the *low-E* string (since G-shape's anchor is on the E string).
  description:
    'Open A major flattened across the top four strings into a barre. The root sits on the A-string; the upper triad lies one fret group above on strings D-G-B.',
  derivation:
    'A major (A–C#–E) on the top strings: A-string open root, D-string fret-2 fifth, G-string fret-2 octave, B-string fret-2 major 3, high-E open fifth. The whole upper trio is exactly one whole step above the root fret — that\'s why a movable A-shape is the classic three-finger or single-finger barre.',
  rootSummary: 'Single root on the A-string, plus an octave root one string up. No low-E root in this shape.',
  connectionHint:
    'Two frets toward the bridge from the A-shape lies the G-shape, anchored on the low-E string. The G-shape\'s top-octave root coincides with the A-shape\'s G-string octave root — they share a note.',
};

const G_SHAPE: CagedShape = {
  id: 'G',
  name: 'G Shape',
  // Open G major = 320003, anchored on the low-E-string root.
  anchorStringIdx: 0,
  cells: [
    cell(0, 0, 'R', true), // low-E root
    cell(1, -1, '3'),
    cell(2, -3, '5'),
    cell(3, -3, 'R'),       // G-string octave
    cell(4, -3, '3'),
    cell(5, 0, 'R'),        // high-E top-octave root
  ],
  nextShape: 'E',
  nextAnchorOffset: 3, // G-shape low-E root → next E-shape low-E root is 3 frets up.
  description:
    'A spread, three-roots shape with the low-E and high-E roots aligned on the same fret. The widest CAGED form — covers a 4-fret span — and the only one with simultaneous low and high roots barred together.',
  derivation:
    'G major (G–B–D) starting from the low-E root: A-string fret-2 major 3 (B), D-string open fifth (D), G-string open root, B-string open major 3 (B), high-E fret-3 root. The shape pairs the two outermost root strings, framing the triad inside.',
  rootSummary: 'Roots on the low-E, G, and high-E strings — three octaves of root, the most of any CAGED shape.',
  connectionHint:
    'Three frets toward the bridge from the G-shape lies the E-shape. The G-shape\'s high-E root is exactly where the next E-shape\'s low-E barre begins — slide the barre finger down a string and you\'re inside the E-shape.',
};

const E_SHAPE: CagedShape = {
  id: 'E',
  name: 'E Shape',
  // Open E major = 022100, anchored on the low-E-string root.
  anchorStringIdx: 0,
  cells: [
    cell(0, 0, 'R', true),
    cell(1, 2, '5'),
    cell(2, 2, 'R'),    // D-string octave
    cell(3, 1, '3'),
    cell(4, 0, '5'),
    cell(5, 0, 'R'),    // high-E top-octave
  ],
  nextShape: 'D',
  nextAnchorOffset: 5, // E-shape low-E root → next D-shape D-string root is 5 frets up.
  description:
    'The classic barre chord shape, anchored on the low-E string. Six strings playable, three roots stacked across the low E, D, and high E — the most rigid and recognizable of the five.',
  derivation:
    'E major (E–G#–B) with low-E open root, A-string fret-2 fifth, D-string fret-2 octave, G-string fret-1 major 3 (G#), B-string open fifth, high-E open root. Barring at any higher fret transposes the whole structure.',
  rootSummary: 'Roots on the low-E, D, and high-E strings — three octaves stacked, defining the most stable barre voicing.',
  connectionHint:
    'Five frets toward the bridge from the E-shape lies the D-shape (anchored on the D-string). The E-shape\'s D-string octave root sits on the same string as the next D-shape\'s D-string root, exactly 5 frets apart.',
};

const D_SHAPE: CagedShape = {
  id: 'D',
  name: 'D Shape',
  // Open D major = xx0232, anchored on the D-string root.
  anchorStringIdx: 2,
  cells: [
    cell(2, 0, 'R', true), // D-string root
    cell(3, 2, '5'),
    cell(4, 3, 'R'),         // B-string octave
    cell(5, 2, '3'),
  ],
  nextShape: 'C',
  nextAnchorOffset: 7, // D-shape D-string root → next C-shape A-string root is 7 frets up the neck.
  description:
    'The tightest shape — only four strings, a compact triangle near the top of the neck. No bass-string root, no high-E note in the canonical form. The most fragile but the easiest to embellish.',
  derivation:
    'D major (D–F#–A) on the inner-treble strings: D-string open root, G-string fret-2 fifth (A), B-string fret-3 octave (D), high-E fret-2 major 3 (F#). The shape stacks two adjacent fret groups; everything below the D-string is silent.',
  rootSummary: 'Single root on the D-string with one octave-up doubling on the B-string. No bass root — pair with a thumb-fretted low note or accept the higher voicing.',
  connectionHint:
    'Seven frets toward the bridge from the D-shape, the cycle returns to the C-shape (one octave above the C-shape\'s original anchor). In practice the D-shape\'s top high-E major 3 sits one fret below the next C-shape\'s A-string root.',
};

export const CAGED_SHAPES: Record<CagedShapeId, CagedShape> = {
  C: C_SHAPE,
  A: A_SHAPE,
  G: G_SHAPE,
  E: E_SHAPE,
  D: D_SHAPE,
};

export const CAGED_ORDER: CagedShapeId[] = ['C', 'A', 'G', 'E', 'D'];

export const CAGED_LIST: CagedShape[] = CAGED_ORDER.map((id) => CAGED_SHAPES[id]);

/** The shape that comes after `id` in the canonical C-A-G-E-D cycle. */
export function nextShape(id: CagedShapeId): CagedShapeId {
  return CAGED_SHAPES[id].nextShape;
}

/** The shape that comes before `id` in the cycle. */
export function prevShape(id: CagedShapeId): CagedShapeId {
  const idx = CAGED_ORDER.indexOf(id);
  return CAGED_ORDER[(idx - 1 + CAGED_ORDER.length) % CAGED_ORDER.length];
}

/**
 * Min / max fret offset of the shape relative to its anchor. The shape's
 * footprint on the neck spans these two offsets.
 */
export function shapeOffsetRange(shape: CagedShape): { min: number; max: number } {
  let min = shape.cells[0].fretOffset;
  let max = shape.cells[0].fretOffset;
  for (const c of shape.cells) {
    if (c.fretOffset < min) min = c.fretOffset;
    if (c.fretOffset > max) max = c.fretOffset;
  }
  return { min, max };
}

/** Quick label used in pickers / chips. */
export function shapeLabel(id: CagedShapeId): string {
  return `${id}-shape`;
}
