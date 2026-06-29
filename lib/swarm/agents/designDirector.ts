// W1 Design Director (fan-out x6) — ONE DesignSpec candidate per seed.
// Generator: gemma-4-31b, reasoning_effort 'none', strict designSpecSchema.
// `seed` selects a distinct aesthetic DIRECTION so the 6 candidates are genuinely
// different (palette mood, real Google Font pairings, radius, density).
import { gemma } from '@/lib/gemma/client';
import { designSpecSchema } from '@/lib/blocks/schemas';
import type { DesignSpec } from '@/lib/blocks/schema';
import type { AgentCtx, Strategy } from '@/lib/swarm/types';

interface Direction {
  label: string;
  guidance: string;
  fonts: string; // real Google Font pairing suggestion
  radius: 'sharp' | 'soft' | 'round';
  density: 'tight' | 'normal' | 'airy';
}

// 6 deliberately divergent directions. Fonts are all real Google Fonts.
const DIRECTIONS: Direction[] = [
  {
    label: 'Bold high-contrast modern',
    guidance: 'Confident, near-black canvas with one electric accent. Big geometric headlines. Startup-grade and unmistakable.',
    fonts: 'Space Grotesk (heading) + Inter (body)',
    radius: 'soft', density: 'normal',
  },
  {
    label: 'Elegant editorial',
    guidance: 'Light, magazine-like, generous whitespace. Refined serif display headings over clean sans body. Luxury, considered, timeless.',
    fonts: 'Playfair Display (heading) + Source Sans 3 (body)',
    radius: 'sharp', density: 'airy',
  },
  {
    label: 'Playful & vibrant',
    guidance: 'Bright, friendly, saturated multi-color energy on a light base. Rounded and approachable. Gen-Z / DTC consumer brand.',
    fonts: 'Poppins (heading) + Nunito Sans (body)',
    radius: 'round', density: 'airy',
  },
  {
    label: 'Minimal Swiss',
    guidance: 'Stark, neutral, mostly monochrome with a single restrained accent. Grid-driven, lots of air. Premium and quiet.',
    fonts: 'Archivo (heading) + Inter (body)',
    radius: 'sharp', density: 'airy',
  },
  {
    label: 'Warm organic artisanal',
    guidance: 'Earthy, sun-warmed palette (clay, sand, olive, terracotta). Characterful serif headings. Craft, hand-made, wholesome.',
    fonts: 'Fraunces (heading) + Work Sans (body)',
    radius: 'soft', density: 'normal',
  },
  {
    label: 'Techy futuristic',
    guidance: 'Deep near-black with neon/cyber accents. Tight, dense, engineered feel. Precise mono-adjacent type. Developer / AI / hardware.',
    fonts: 'Sora (heading) + IBM Plex Sans (body)',
    radius: 'soft', density: 'tight',
  },
];

const SYSTEM = `You are an award-winning Art Director generating ONE distinct visual identity (a DesignSpec) for a brand. You think in real, usable color systems and real Google Font pairings.

Hard rules for the palette (6 hex colors, all "#rrggbb"):
- bg: page background. surface: slightly raised card/section bg (clearly distinct from bg).
- text: body text — MUST have strong contrast against bg (WCAG AA, ratio >= 4.5).
- muted: secondary text — readable on bg but softer than text.
- primary: the dominant brand/action color. accent: a secondary highlight, different hue from primary.
- If bg is dark, text must be light; if bg is light, text must be dark. Never low-contrast.
- fontHeading / fontBody: exact Google Font family names (real, e.g. "Space Grotesk", "Inter").
- radius: sharp | soft | round. density: tight | normal | airy. mood: a short evocative phrase.
Commit hard to the assigned aesthetic direction — do not hedge toward a safe default. Output only the DesignSpec object.`;

export async function designDirector(strategy: Strategy, seed: number, ctx: AgentCtx): Promise<DesignSpec> {
  const dir = DIRECTIONS[((seed % DIRECTIONS.length) + DIRECTIONS.length) % DIRECTIONS.length];
  const { data } = await gemma<DesignSpec>(
    [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: `Brand: ${strategy.name} — ${strategy.tagline}
Positioning: ${strategy.positioning}
Audience: ${strategy.audience}
Voice: ${strategy.voice}

ASSIGNED AESTHETIC DIRECTION #${seed}: "${dir.label}"
${dir.guidance}
Suggested type pairing (use these or an equally strong real Google Fonts pairing in the same spirit): ${dir.fonts}.
Lean toward radius:"${dir.radius}" and density:"${dir.density}" unless the brand clearly demands otherwise.

Design colors that fit BOTH this direction AND the ${strategy.audience} audience. Return the DesignSpec.`,
      },
    ],
    {
      schema: designSpecSchema,
      schemaName: 'design_spec',
      reasoning_effort: 'none',
      maxTokens: 500,
      temperature: 0.9,
      runId: ctx.runId,
      agent: 'designDirector',
      phase: 'W1',
    },
  );
  return data;
}
