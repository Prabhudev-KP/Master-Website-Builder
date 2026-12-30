import { FeatureSchema } from '../schema/index.ts';
import type { Feature, Block } from '../schema/index.ts';

const base = {
  version: '1', requires: [], alternatives: [], conflicts: [], targets: ['static-mpa'],
  cost: 'free', available: true, provides: [], files: [], safeguards: [], tests: ['clean export'],
} as const;
function feature(overrides: Partial<Feature> & Pick<Feature,'id'|'label'>): Feature {
  return FeatureSchema.parse({ ...base, ...overrides });
}
export const catalog = [
  feature({id:'core',label:'Static page shell',files:['assets/site.css','_headers'],safeguards:['escape content','safe headers']}),
  feature({id:'portfolio',label:'Project gallery',requires:['core']}),
  feature({id:'contact.email',label:'Email link',requires:['core']}),
  feature({id:'menu',label:'Menu and prices',requires:['core'],provides:['items']}),
  feature({id:'basket',label:'Local basket',requires:['menu'],files:['assets/basket.css','assets/basket.js'],tests:['quantity and total','removal']}),
  feature({id:'order.message',label:'Message enquiry',requires:['basket'],files:['assets/message.js'],safeguards:['explicit outbound handoff']}),
  feature({id:'identity',label:'Accounts (planned)',available:false,cost:'provider',targets:['dynamic-mpa','dynamic-spa']}),
  feature({id:'payment',label:'Payments (planned)',available:false,cost:'provider',targets:['dynamic-mpa','dynamic-spa']}),
] satisfies Feature[];

export const blockRequirements: Record<Block['type'], string[]> = {
  shape:['core'],table:['core'],chart:['core'],drawing:['core'],image:['core'],footer:['core'],feature:['core'],testimonial:['core'],faq:['core'],cta:['core'],heading:['core'],paragraph:['core'],section:['core'],header:['core'],logo:['core'],navItem:['core'],hero:['core'],dish:['core'],
  projects:['portfolio'],menuList:['menu'],'contact':['contact.email'],
};
export const presets = {
  'personal.portfolio': ['portfolio','contact.email'],
  'food.cafe': ['menu'],
} as const;
