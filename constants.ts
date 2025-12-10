import { PresetScenario } from './types';

// ==========================================
// 🗄️ SUPABASE CONFIGURATION
// ==========================================

// Helpers to get env vars safely across different build environments (Vite, Next, CRA)
const getEnv = (key: string, viteKey: string) => {
  if (typeof process !== 'undefined' && process.env) {
    return process.env[key] || process.env[viteKey];
  }
  if (typeof import.meta !== 'undefined' && (import.meta as any).env) {
    return (import.meta as any).env[viteKey];
  }
  return undefined;
};

// Prioritize Environment Variables, fallback to hardcoded strings for development convenience
export const SUPABASE_URL = getEnv('SUPABASE_URL', 'VITE_SUPABASE_URL') || "https://tyuaodiesuqyawwthgfm.supabase.co";
export const SUPABASE_ANON_KEY = getEnv('SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY') || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR5dWFvZGllc3VxeWF3d3RoZ2ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM4MTI1NzYsImV4cCI6MjA3OTM4ODU3Nn0.9H4LPmXjbYd5h88QMqJG7e287rAvGtOavTy7pqNZ_RY";

// Placeholder Lemon Squeezy configuration
export const LEMON_SQUEEZY_CONFIG = {
  starterLink: '#',
  proLink: '#',
  agencyLink: '#'
};

export interface UserProfile {
  id: string;         // UUID from Auth
  full_name: string;  // User Name
  email: string;      // User Email
  credits: number;    // Credit Balance
  plan: string;       // Subscription Plan
}

export interface AspectRatioOption {
  id: string;
  label: string;
  value: string;
  description: string;
  icon: string;
}

export const ASPECT_RATIO_OPTIONS: AspectRatioOption[] = [
  {
    id: 'square',
    label: 'Square (1:1)',
    value: '1:1',
    description: 'Ideal for Instagram posts & Product listings',
    icon: 'square'
  },
  {
    id: 'story',
    label: 'Story (9:16)',
    value: '9:16',
    description: 'Ideal for TikTok, Reels & Stories',
    icon: 'phone'
  },
  {
    id: 'landscape',
    label: 'Banner (16:9)',
    value: '16:9',
    description: 'Ideal for Web Headers & YouTube',
    icon: 'monitor'
  },
  {
    id: 'portrait',
    label: 'Portrait (3:4)',
    value: '3:4',
    description: 'Ideal for Pinterest & Facebook',
    icon: 'portrait'
  }
];

export const MARKETING_PRESETS: PresetScenario[] = [
  {
    id: 'standard',
    label: 'Standard Ad',
    icon: '📢',
    prompt: 'El producto de esta imagen en una fotografía de producto profesional, hiperrealista, fondo limpio y minimalista, iluminación suave y bien equilibrada, alto nivel de detalle, enfoque claro en el producto, composición centrada, espacio negativo alrededor para añadir texto o logo, estilo anuncio publicitario moderno, calidad ultra HD, apariencia premium.',
    aspectRatio: '1:1'
  },
  {
    id: 'ecommerce',
    label: 'Ecommerce Pro',
    icon: '🛍️',
    prompt: 'El producto de esta imagen en estilo fotografía de ecommerce, fondo blanco o muy claro, iluminación uniforme de estudio, sombras suaves debajo del producto, colores reales y bien balanceados, hiperrealista, enfoque nítido, sin distracciones en el fondo, ideal para anuncios en redes sociales y tiendas online, alta resolución.',
    aspectRatio: '1:1'
  },
  {
    id: 'social',
    label: 'Social Media',
    icon: '📱',
    prompt: 'El producto de esta imagen como protagonista de un anuncio para redes sociales, fondo moderno y minimalista, diseño limpio, iluminación profesional, aspecto hiperrealista, el producto claramente visible y atractivo, espacio a los lados para texto publicitario, estética contemporánea, perfecto para campañas de marketing digital.',
    aspectRatio: '3:4'
  },
  {
    id: 'floating',
    label: 'Floating Impact',
    icon: '✨',
    prompt: 'El producto de esta imagen flotando ligeramente sobre el fondo, estilo estudio fotográfico, iluminación suave desde arriba y los lados, sombras realistas debajo del producto, hiperrealista, detalles muy definidos, fondo simple y elegante, composición pensada para anuncio publicitario, espacio libre para añadir copy y logo.',
    aspectRatio: '1:1'
  },
  {
    id: 'lifestyle',
    label: 'Lifestyle',
    icon: '🌿',
    prompt: 'El producto de esta imagen en una escena de uso diario, entorno moderno y limpio, estilo lifestyle, iluminación natural suave, hiperrealista, el producto claramente visible y protagonista, fondo ligeramente desenfocado para resaltar el producto, aspecto profesional ideal para anuncios y campañas de branding.',
    aspectRatio: '1:1'
  },
  {
    id: 'premium',
    label: 'Premium Brand',
    icon: '💎',
    prompt: 'El producto de esta imagen presentado como producto de marca premium, fondo elegante y minimalista, iluminación profesional con reflejos suaves que realzan la forma del producto, hiperrealismo, textura y detalles muy definidos, composición sofisticada, ideal para anuncios de alta gama, calidad ultra HD.',
    aspectRatio: '1:1'
  },
  {
    id: 'banner',
    label: 'Web Banner',
    icon: '🖥️',
    prompt: 'El producto de esta imagen en composición horizontal tipo banner publicitario, fondo limpio y moderno, iluminación equilibrada, hiperrealista, el producto a un lado y espacio amplio al otro lado para texto y botones, diseño pensado para cabecera de página web o anuncio, estilo profesional y atractivo.',
    aspectRatio: '16:9'
  },
  {
    id: 'packshot',
    label: 'Multi Packshot',
    icon: '📦',
    prompt: 'Varios unidades del producto de esta imagen organizados de forma estética sobre una superficie limpia, iluminación suave y homogénea, hiperrealista, vista ligeramente en perspectiva, composición ordenada tipo catálogo, fondo simple, ideal para anuncios, brochures y fichas de producto.',
    aspectRatio: '1:1'
  }
];

export const MAX_GENERATION_HISTORY = 20;