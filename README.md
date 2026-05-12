# Workshop — Multi-Instrument Music Theory Lab

A local-first web app for music theory and instrument fluency. Two modes
× two instruments share a single theory engine:

- **Modes**: *Practice* (mic-driven exercises) · *Explore* (interactive
  harmony lab — scales, modes, chords, harmonic fields, comparison).
- **Instruments**: *Guitar* (22-fret fretboard) · *Keyboard* (4-octave
  piano).

Pick any combination. The same selection (e.g. C Lydian) renders on
either instrument; exercise progress (e.g. "find every C") tracks
correctly on both.

No accounts. No backend. No cloud. Audio never leaves the AudioContext.

---

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`).

- Top-left: switch between **Practice** and **Explore**.
- Right of that: switch between **Guitar** and **Keyboard**.
- In Practice, click *Enable microphone* — your guitar's notes (or
  anything monophonic the mic hears) drive the exercise. On the keyboard
  you can also click keys directly; clicks register as played notes and
  produce a soft tone.

For a production build:

```bash
npm run build
npm run preview
```

Type-check only: `npm run typecheck`.

---

## What it does

### Practice mode

- Find-all exercises (e.g. *find every C*) — total expected count comes
  from the active instrument (5 Cs across the keyboard, 4 across a
  22-fret guitar).
- Sequence exercises (e.g. *play C → D → E*) — order matters; instrument
  doesn't.
- Live mic detection with smoothing/refractory; click-to-play on the
  keyboard; both feed the same validator.
- Correct notes ping green; wrong ones flash red on the readout.

### Explore mode

- **Scale view** — pick a root + scale (7 modes, harmonic / melodic
  minor, major / minor pentatonic, blues). Root is yellow; modal
  characteristic notes pulse; other scale tones dim. Choose to display
  *Names* / *Intervals* / *Degrees*.
- **Chord view** — pick a root + chord (triads, suspended, sevenths).
  Click a chord in a scale's harmonic field to drop into the chord view
  with the parent scale shown dim behind the chord tones.
- **Compare view** — two scales side by side. A-only notes red,
  B-only notes green, shared notes calm. Try **Ionian vs Mixolydian**
  (b7 lights up) or **Major vs Minor Pentatonic**.
- **Harmonic field** — for diatonic scales, the side panel shows roman
  numeral seventh chords (I, ii, iii, IV, V7, vi, vii°).
- **Click any note / key to hear it** — short triangle-wave tone via a
  shared AudioContext.

Switching instrument keeps your selection. Switch from Guitar to
Keyboard while exploring D Dorian; the keyboard immediately renders the
same scale.

---

## Architecture

### Layers

```
THEORY ENGINE (pure TS, no instrument knowledge)
   │
   │   pitch classes · MIDIs · scales · modes · chords ·
   │   intervals · harmonic fields · transposition
   ▼
ABSTRACT MUSICAL DATA  (VoicingNote[], target PCs, MIDIs)
   │
   ▼
INSTRUMENT REGISTRY  (guitar · keyboard)
   │
   ├─ Renderer (React component, instrument-specific geometry)
   ├─ midisForPitchClass(pc) → MIDIs in the instrument's range
   └─ range  (lowMidi, highMidi)
   │
   ▼
INSTRUMENT RENDERER  ← unified InstrumentRendererProps
   ├─ voicing / displayMode / rootPitchClass     (theory layer)
   ├─ targetPitchClasses / completedMidis        (practice layer)
   ├─ feedback / detectedMidi                    (input layer)
   └─ onUserPlay                                 (click / future MIDI)
```

The theory engine knows nothing about strings, frets, keys, octaves of
black/white. Instruments translate MIDI numbers into geometry and back.

### Folder structure

```
src/
  music-theory/      Pure TS engine — no UI, no geometry
    notes.ts         pitch class, MIDI/freq conversion, parsers
    intervals.ts     interval helpers
    scales.ts        scale + mode catalog (data-driven, with descriptions)
    chords.ts        chord catalog + matchChord
    harmony.ts       diatonic field generator, scale diff, interval names

  instruments/       Instrument abstraction + per-instrument modules
    types.ts         InstrumentRendererProps, InstrumentDef, NoteTone, VoicingNote
    registry.ts      INSTRUMENTS map + getInstrument(id)
    guitar/
      geometry.ts    Tuning, FretPosition, midisForPitchClassGuitar, inlays
      GuitarRenderer.tsx
      FretboardNote.tsx
      index.ts       guitarDef
    keyboard/
      geometry.ts    Layout, midisForPitchClassKeyboard, isBlackKey
      KeyboardRenderer.tsx
      KeyboardKey.tsx
      index.ts       keyboardDef

  audio/
    microphone.ts    getUserMedia + AnalyserNode + RMS
    synth.ts         tiny click-to-play tone generator
  pitch-detection/   pitchy estimator + StableNoteTracker

  exercises/         Instrument-agnostic exercise core
    types.ts         FindAllExercise/SequenceExercise carry pitch classes only
    generator.ts     random exercises
    validator.ts     pure; takes expectedMidis from caller for done check

  store/appStore.ts  Mode + instrument + mic + exercise state
  explore/           Theory-workspace store + voicing builders
  hooks/             useMicrophone, usePitchDetection
  views/
    PracticeView.tsx       exercise flow (uses active instrument's renderer)
    ExploreView.tsx        theory workspace (uses active instrument's renderer)
    explore/               pickers, toolbar, side & bottom panels
  ui/                Shared shell: TopBar, ModeTabs, InstrumentTabs,
                     Meter, MicButton, DetectedNote, Progress
  fretboard/         Re-export shim → instruments/guitar (legacy compat)

  App.tsx, main.tsx, index.css
```

### Switching instruments

`useAppStore.instrument` is the single source of truth. The TopBar's
**InstrumentTabs** mutates it. Both `PracticeView` and `ExploreView`
read it and render `getInstrument(id).Renderer`. Switching:

- **Practice**: progress resets (each instrument has a different "done"
  count for find-all). Exercise itself (target / steps) is preserved.
- **Explore**: nothing about the selection changes — voicings are
  pitch-class-based, so the same `VoicingNote[]` renders correctly
  on either renderer.

### Practice tracking is MIDI-based

Iteration 1 stored completed positions as `"string:fret"` ids. Iteration
3 switched to MIDIs:

```ts
interface ExerciseProgress {
  completedMidis: number[];
  currentStep: number;
  done: boolean;
}
```

A completed C4 is a completed C4 on either instrument. The view computes
`expectedMidis` from `instrument.midisForPitchClass(target)` and feeds it
to the pure validator — the validator itself stays instrument-agnostic.

### The renderer contract

Every instrument exports a React component matching:

```ts
interface InstrumentRendererProps {
  // Theory layer
  voicing?: VoicingNote[];
  displayMode?: DisplayMode;
  rootPitchClass?: PitchClass | null;

  // Practice layer
  targetPitchClasses?: PitchClass[];
  completedMidis?: Set<number>;
  feedback?: FeedbackFlash | null;

  // Input
  detectedMidi?: number | null;
  onUserPlay?: (midi: number) => void;

  // Layout
  compact?: boolean;
}
```

Both `GuitarRenderer` and `KeyboardRenderer` interpret these the same
way — the priority of layers (voicing → target → completed → detected →
root) is identical. Only the *geometry* differs: dots on
(string × fret) vs colored markers on piano keys.

### Music-theory engine

Single source of truth: pitch class (0–11) and MIDI (semitone absolute
pitch). `f = 440 · 2^((m − 69) / 12)`.

Scales are data:

```ts
interface ScaleDef {
  id: string;
  name: string;
  intervals: number[];     // [0,2,4,5,7,9,11] for Ionian
  degreeLabels: string[];  // ['1','2','3','4','5','6','7']
  characteristic?: number[]; // modal flavor indices
  diatonic?: boolean;
  category: 'mode' | 'minor' | 'pentatonic' | 'blues' | 'major';
  description?: string;
}
```

Chord defs likewise carry intervals + degree labels + symbol;
`matchChord(intervals)` reverse-looks-up a chord name from a sorted set
of intervals. `buildHarmonicField(scale, root)` stacks thirds from each
scale degree and labels each chord with both a roman numeral and a
concrete name.

Adding a scale or chord = one entry in the catalog — pickers, harmonic
fields, voicings, comparison, and side-panel info all auto-handle it.

### Voicing layer (the bridge)

`VoicingNote = { pitchClass, tone, label?, midi? }` is the single
abstraction every renderer consumes. `explore/voicing.ts` produces
`VoicingNote[]` from theory selections; renderers map them to
geometry-specific dots. New view types (e.g. *chord-tones-only-of-current-scale-degree*)
just add a new builder function — no renderer changes.

---

## Dependencies

Runtime:

| Package        | Why                                                  |
| -------------- | ---------------------------------------------------- |
| `react`/`-dom` | UI framework                                         |
| `zustand`      | Two stores: `appStore` (mode/instrument/mic/exercise) and `exploreStore` (theory selection) |
| `pitchy`       | Monophonic pitch detection (autocorrelation)         |

Dev:

| Package                                    | Why                       |
| ------------------------------------------ | ------------------------- |
| `vite`, `@vitejs/plugin-react`             | Dev + production bundler  |
| `typescript`                               | Type-safety in domain     |
| `tailwindcss`, `postcss`, `autoprefixer`   | Styling                   |
| `@types/react*`                            | Types                     |

Bundle: ~207KB raw / ~65KB gzipped.

---

## Renderer strategy

- **Guitar** — SVG fretboard. White note dots over black board, strings
  as horizontal lines, frets vertical, inlays at standard positions.
  Tones drive the dot's stroke + fill (root yellow, chord cyan, scale
  dim, completed green, detected white-on-cyan, etc.).
- **Keyboard** — SVG piano. Default white/black keys keep the natural
  piano look; highlighted keys get a tinted overlay + a colored marker
  dot near the bottom + colored label. This preserves the instrument's
  visual identity while showing role — a piano shouldn't look like a
  Christmas tree.
- Both honor the same `displayMode`: *Name* shows note letters,
  *Interval* shows scale-degree labels (`b3`, `#4`), *Degree* shows
  positional numbers (1, 2, 3…).

---

## Extending — how to add things without restructuring

### Add an instrument (e.g. *bass*, *ukulele*)

1. Create `src/instruments/bass/`:
   - `geometry.ts` — tuning, range, `midisForPitchClass`, drawing helpers.
   - `BassRenderer.tsx` — implements `InstrumentRendererProps` (start by
     copying `GuitarRenderer.tsx` and changing the tuning).
   - `index.ts` — exports `bassDef: InstrumentDef`.
2. Add `bass: bassDef` to `INSTRUMENTS` in `instruments/registry.ts`.
3. Done. It appears in `InstrumentTabs` and works in every existing
   view. No theory changes. No exercise changes.

### Add a scale or chord

Add an entry in `src/music-theory/scales.ts` or `chords.ts`. Pickers,
voicings, harmonic field, side-panel info — all auto-handle it.

### Add a renderer tone

Add a value to `NoteTone` in `instruments/types.ts` and a style entry in
each renderer's tone-style table.

### Add a voicing scheme (new highlight strategy)

Write `buildXxxVoicing(selection, displayMode)` in
`src/explore/voicing.ts` and consume from a new view.

### Add a display label scheme (e.g. solfège)

Add an option to `DisplayModeToggle` and a `case` in `labelFor()` in
`voicing.ts`.

---

## Future roadmap (not implemented)

- **MIDI input** — replace mic with a `useMIDI` hook that emits
  `PitchReading`s through the same `registerPlayedNote` path.
- **Bass / ukulele / mandolin** — drop-in via the registry.
- **Voice leading analysis** — `connect(a, b): Mapping[]` over chord
  voicings; render arrows on either renderer.
- **Chord progressions** — sequence of harmonic-field chords with an
  active-chord highlight; reuse the existing chord renderer.
- **Improvisation guidance** — over an active scale + chord,
  re-color chord tones bright vs scale tones dim. The voicing builder
  can already do this.
- **Ear training** — synthesize an interval / chord with the existing
  `synth.ts` and ask the user to identify it.
- **Statistics / history** — persist `feedback` events to localStorage.
- **Tauri / Electron packaging** — point Tauri at the Vite build.

---

## Design philosophy

- **Theory is data, not code.** Scales and chords are entries in a
  dictionary. Adding one doesn't require touching a renderer.
- **Theory has no instrument.** Music-theory modules don't know strings
  exist; instrument modules don't know what a Lydian mode is. They meet
  at `VoicingNote[]` and `MIDI numbers`.
- **One renderer contract.** Both guitar and keyboard implement the same
  props. View code never asks *"is this a fretboard?"* — it just renders
  the active instrument's `Renderer` with the same props.
- **No gamification.** No XP, no streaks, no badges.
- **Mic is opt-in. Click-to-play just works.** Audio is local. Practice
  on either instrument with either input.
