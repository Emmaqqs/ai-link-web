import { Cover } from "./sections/Cover";
import { PriceBadge } from "./sections/PriceBadge";
import { Badges } from "./sections/Badges";
import { Title } from "./sections/Title";
import { Copy } from "./sections/Copy";
import { SocialProofSection } from "./sections/SocialProofSection";
import { TrustBox } from "./sections/TrustBox";
import { CTAs } from "./sections/CTAs";
import { Marketplaces } from "./sections/Marketplaces";
import { Footer } from "./sections/Footer";
import { Reviews } from "./sections/Reviews";
import { Chatbot } from "./sections/Chatbot";
import type { SectionCtx } from "./sections/types";
import type { LayoutConfig } from "@/lib/services/inventory";

export const DEFAULT_LAYOUT: LayoutConfig = {
  sections: ['cover', 'price_badge', 'badges', 'title', 'copy', 'social_proof', 'trust_box', 'ctas', 'marketplaces', 'footer', 'reviews', 'chatbot'],
  accent: null,
  emphasis: 'price',
  density: 'spacious',
  rubro: 'otro',
  generated_at: '',
};

export function renderSection(key: string, ctx: SectionCtx): React.ReactNode {
  switch (key) {
    case 'cover':
      return <Cover key={key} product={ctx.product} isFlashSaleActive={ctx.isFlashSaleActive} />;
    case 'price_badge':
      return (
        <div key={key} className="px-6 pt-8 relative">
          <PriceBadge
            product={ctx.product}
            isFlashSaleActive={ctx.isFlashSaleActive}
            currentPrice={ctx.currentPrice}
            brandColor={ctx.brandColor}
          />
        </div>
      );
    case 'badges':
      return (
        <div key={key} className="px-6 mt-6">
          <Badges product={ctx.product} isFlashSaleActive={ctx.isFlashSaleActive} brandColor={ctx.brandColor} />
        </div>
      );
    case 'title':
      return (
        <div key={key} className="px-6">
          <Title product={ctx.product} />
        </div>
      );
    case 'copy':
      return (
        <div key={key} className="px-6">
          <Copy product={ctx.product} />
        </div>
      );
    case 'social_proof':
      return (
        <div key={key} className="px-6">
          <SocialProofSection />
        </div>
      );
    case 'trust_box':
      return (
        <div key={key} className="px-6">
          <TrustBox businessInfo={ctx.businessInfo} brandColor={ctx.brandColor} isBusinessOpen={ctx.isBusinessOpen} />
        </div>
      );
    case 'ctas':
      return (
        <div key={key} className="px-6 pb-2">
          <CTAs
            product={ctx.product}
            businessInfo={ctx.businessInfo}
            brandColor={ctx.brandColor}
            isBusinessOpen={ctx.isBusinessOpen}
            storePath={ctx.storePath}
            whatsappUrl={ctx.whatsappUrl}
          />
        </div>
      );
    case 'marketplaces':
      return (
        <div key={key} className="px-6">
          <Marketplaces product={ctx.product} />
        </div>
      );
    case 'footer':
      return <Footer key={key} />;
    case 'reviews':
      return <Reviews key={key} product={ctx.product} brandColor={ctx.brandColor} />;
    case 'chatbot':
      return <Chatbot key={key} product={ctx.product} brandColor={ctx.brandColor} businessBrainPrompt={ctx.businessBrainPrompt} />;
    default:
      return null;
  }
}
