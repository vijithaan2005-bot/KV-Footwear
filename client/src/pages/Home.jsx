import { lazy, Suspense } from 'react';
import Hero from '../components/home/Hero';
import FeatureStory from '../components/home/FeatureStory';
import CraftStory from '../components/home/CraftStory';
import CategoryCards from '../components/home/CategoryCards';
import FinalCTA from '../components/home/FinalCTA';
import ErrorBoundary from '../components/ui/ErrorBoundary';
import useDocumentTitle from '../hooks/useDocumentTitle';

// three.js is heavy: load it only for the home page, after the first paint
const HeroScene = lazy(() => import('../animations/HeroScene'));

/* One fixed 3D canvas sits behind the page content: a moving crystal world, plus ONE hero shoe that comes down the page,
   docks in each section's <StageLane> and turns into a different colourway there (crystal burst). See animations/HeroScene.jsx. */
export default function Home() {
  useDocumentTitle('');
  return (
    <>
      <ErrorBoundary><Suspense fallback={null}><HeroScene /></Suspense></ErrorBoundary>
      <Hero />
      <FeatureStory />
      <CraftStory />
      <CategoryCards />
      <FinalCTA />
    </>
  );
}
