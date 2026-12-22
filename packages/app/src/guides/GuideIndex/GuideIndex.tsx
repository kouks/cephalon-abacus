import { LandingHeader } from '@/landing/LandingHeader/LandingHeader';
import { Footer } from '@/shell/Footer/Footer';
import { LinkButton } from '@/ui/LinkButton/LinkButton';

import { GuideList } from '../GuideList/GuideList';
import { main, page } from '../Page.css';

/** The guides' own page (ABA-651), at `/guides`: every guide, under its title. */
export const GuideIndex = () => (
  <div className={page}>
    <LandingHeader>
      <LinkButton href="/">Open the app</LinkButton>
    </LandingHeader>
    <main className={main}>
      <GuideList id="guides" title="Warframe damage guides" isPage />
    </main>
    <Footer />
  </div>
);
