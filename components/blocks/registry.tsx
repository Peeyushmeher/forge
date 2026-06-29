import type { ComponentType } from 'react';
import type { BlockType } from '@/lib/blocks/schema';
import type { BlockProps } from './types';
import Nav from './Nav';
import Hero from './Hero';
import Logos from './Logos';
import Features from './Features';
import Showcase from './Showcase';
import Testimonials from './Testimonials';
import Pricing from './Pricing';
import Faq from './Faq';
import Cta from './Cta';
import Footer from './Footer';

export const registry: Record<BlockType, ComponentType<BlockProps>> = {
  nav: Nav, hero: Hero, logos: Logos, features: Features, showcase: Showcase,
  testimonials: Testimonials, pricing: Pricing, faq: Faq, cta: Cta, footer: Footer,
};
