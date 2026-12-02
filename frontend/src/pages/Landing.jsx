import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ReactLenis, useLenis } from 'lenis/react';
import { MotionConfig, useReducedMotion } from 'motion/react';
import Centres from '../components/landing/Centres';
import Footer from '../components/landing/Footer';
import Hero from '../components/landing/Hero';
import Nav from '../components/landing/Nav';
import Pipeline from '../components/landing/Pipeline';
import Roles from '../components/landing/Roles';
import RulesPlayground from '../components/landing/RulesPlayground';
import Safeguards from '../components/landing/Safeguards';
import { ScrollProgress } from '../components/vendor/skiper/ScrollProgress';

gsap.registerPlugin(ScrollTrigger);

// Keeps GSAP ScrollTrigger (React Bits ScrollReveal) in step with Lenis smooth scrolling (Skiper UI).
function LenisSync() {
  useLenis(() => ScrollTrigger.update());
  return null;
}

function Page() {
  return (
    <MotionConfig reducedMotion="user">
      <Nav />
      <main>
        <Hero />
        <Pipeline />
        <RulesPlayground />
        <Roles />
        <Safeguards />
        <Centres />
      </main>
      <Footer />
      <ScrollProgress />
    </MotionConfig>
  );
}

export default function Landing() {
  const reduce = useReducedMotion();
  if (reduce) return <Page />;

  return (
    <ReactLenis root options={{ lerp: 0.1, anchors: { offset: -72 } }}>
      <LenisSync />
      <Page />
    </ReactLenis>
  );
}
