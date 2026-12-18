import { CalculatorTeaserSection } from '../components/home/CalculatorTeaserSection.tsx'
import { ComfortFlowSection } from '../components/home/ComfortFlowSection.tsx'
import { ContactBannerSection } from '../components/home/ContactBannerSection.tsx'
import { HeroSection } from '../components/home/HeroSection.tsx'
import { LocationMapSection } from '../components/home/LocationMapSection.tsx'
import { RecommendationTeaserSection } from '../components/home/RecommendationTeaserSection.tsx'
import { RoomCollectionSection } from '../components/home/RoomCollectionSection.tsx'
import { TestimonialsSection } from '../components/home/TestimonialsSection.tsx'
import { TrackingTeaserSection } from '../components/home/TrackingTeaserSection.tsx'

export function HomePage() {
  return (
    <>
      <HeroSection />
      <RoomCollectionSection />
      <RecommendationTeaserSection />
      <ComfortFlowSection />
      <CalculatorTeaserSection />
      <TrackingTeaserSection />
      <TestimonialsSection />
      <ContactBannerSection />
      <LocationMapSection />
    </>
  )
}
