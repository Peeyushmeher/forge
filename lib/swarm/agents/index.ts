// Atomic swarm agents (docs/spec.md section 5, interfaces.md). B3 orchestrates these.
export { strategist } from './strategist';
export { designDirector } from './designDirector';
export { blockWriter } from './blockWriter';
export { tournamentJudge } from './tournamentJudge';
export { visionCritic } from './visionCritic';
export { brandKit } from './brandKit';
export { socialPost } from './socialPost';

export type {
  AgentCtx, Strategy, PagePlan, JudgeVerdict, Critique,
  BrandKit, BrandColor, TypeScale, TypeScaleEntry, SocialPost,
  BlockWriterArgs, TournamentJudgeArgs, VisionCriticArgs, BrandKitArgs, SocialPostArgs,
} from '@/lib/swarm/types';
