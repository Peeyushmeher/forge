import type { Block, BlockType, DesignSpec } from '@/lib/blocks/schema';

// Every block component implements this. Variant switching is internal (block.variant 0..2).
export interface BlockProps<T extends BlockType = BlockType> {
  block: Block<T>;
  design: DesignSpec;
}
