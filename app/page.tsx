import { ActionBar } from '@/components/ActionBar';
import { Advice } from '@/components/Advice';
import { Advisors } from '@/components/Advisors';
import { Again } from '@/components/Again';
import { Backed } from '@/components/Backed';
import { Careers } from '@/components/Careers';
import { Demo } from '@/components/Demo';
import { Experience } from '@/components/Experience';
import { Faq } from '@/components/Faq';
import { Finale } from '@/components/Finale';
import { Footer } from '@/components/Footer';
import { Hero } from '@/components/Hero';
import { Nav } from '@/components/Nav';
import { Price } from '@/components/Price';
import { Steps } from '@/components/Steps';
import { Years } from '@/components/Years';

export default function Page() {
  return (
    <>
      <Nav />
      <Experience />
      <main id="main">
        <Hero />
        <Advice />
        <Demo />
        <Years />
        <Steps />
        <Careers />
        <Again />
        <Advisors />
        <Backed />
        <Price />
        <Faq />
        <Finale />
      </main>
      <Footer />
      <ActionBar />
    </>
  );
}
