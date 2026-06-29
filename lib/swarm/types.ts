// Shared agent IO types for the Forge swarm (docs/spec.md section 5, interfaces.md).
// Strategy + DesignSpec drive everything; Critique/BrandKit/SocialPost are agent outputs.
import type { Block, BlockType, DesignSpec } from '@/lib/blocks/schema';

// Every atomic agent receives this context so its calls light up the live feed.
export interface AgentCtx {
  runId: string;
}

// --- W0 Strategist --------------------------------------------------------
export interface PagePlan {
  name: string;
  path: string;
  blockTypes: BlockType[];
}
export interface Strategy {
  name: string;
  tagline: string;
  positioning: string;
  audience: string;
  voice: string;
  valueProps: string[];
  pagePlan: PagePlan[];
}

// --- W2 Tournament judge (vision) ----------------------------------------
export interface JudgeVerdict {
  winner: number; // the winning candidate's design seed
  reasons: string;
}

// --- W5 Vision critic -----------------------------------------------------
// patch may change variant / content / image.query of the reviewed block.
export interface Critique {
  score: number;
  issues: string[];
  patch?: Partial<Block>;
}

// --- Side-quest: Brand kit ------------------------------------------------
export interface BrandColor {
  name: string;
  hex: string;
  usage: string;
}
export interface TypeScaleEntry {
  name: string;
  sizeRem: number;
  weight: number;
  usage: string;
}
export interface TypeScale {
  headingFont: string;
  bodyFont: string;
  entries: TypeScaleEntry[];
}
export interface BrandKit {
  logoSvg: string;
  monogramSvg: string;
  colorGuide: BrandColor[];
  typeScale: TypeScale;
  voice: string;
  taglines: string[];
  adCopy: string[];
}

// --- Side-quest: Social wall ---------------------------------------------
export interface SocialPost {
  platform: string;
  caption: string;
  hashtags: string[];
  imageQuery: string;
}

// --- Agent argument bundles ----------------------------------------------
export interface BlockWriterArgs {
  blockType: BlockType;
  page: { name: string; path: string };
  strategy: Strategy;
  design: DesignSpec;
}
export interface TournamentJudgeArgs {
  candidates: { seed: number; png: Buffer }[];
  strategy: Strategy;
}
export interface VisionCriticArgs {
  block: Block;
  png: Buffer;
  design: DesignSpec;
}
export interface BrandKitArgs {
  strategy: Strategy;
  design: DesignSpec;
}
export interface SocialPostArgs {
  strategy: Strategy;
  design: DesignSpec;
  idx: number;
}
