import { create } from 'zustand';
import {
  DEFAULT_SETTINGS,
  type PipelineSettings,
  type PipelineStatus,
} from '../audio/pipeline';

type StageKey = keyof PipelineSettings;

interface AudioSettingsState {
  settings: PipelineSettings;
  status: PipelineStatus;
  panelOpen: boolean;

  setSettings: (s: PipelineSettings) => void;
  updateStage: <K extends StageKey>(key: K, patch: Partial<PipelineSettings[K]>) => void;
  toggleStage: (key: StageKey) => void;
  resetSettings: () => void;

  setStatus: (s: PipelineStatus) => void;
  togglePanel: () => void;
  setPanelOpen: (open: boolean) => void;
}

export const useAudioSettingsStore = create<AudioSettingsState>((set) => ({
  settings: DEFAULT_SETTINGS,
  status: { kind: 'idle' },
  panelOpen: false,

  setSettings: (settings) => set({ settings }),
  updateStage: (key, patch) =>
    set((state) => ({
      settings: {
        ...state.settings,
        [key]: { ...state.settings[key], ...patch },
      },
    })),
  toggleStage: (key) =>
    set((state) => ({
      settings: {
        ...state.settings,
        [key]: { ...state.settings[key], enabled: !state.settings[key].enabled },
      },
    })),
  resetSettings: () => set({ settings: DEFAULT_SETTINGS }),

  setStatus: (status) => set({ status }),
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  setPanelOpen: (open) => set({ panelOpen: open }),
}));
