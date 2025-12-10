export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
}

export interface PresetScenario {
  id: string;
  label: string;
  icon: string;
  prompt: string;
  aspectRatio?: "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
}

export type ViewMode = 'upload' | 'editor';