import Link from 'next/link'
import { getServiceTiles } from '@/libs/serviceTiles'
import SectionTitle, { SECTION_BG } from './SectionTitle'
import { getSettings } from '@/libs/settings'
import {
  sectionIntroClass,
  servicePageClass,
  serviceBoxClass,
  featuresServiceClass,
  featuresServiceImgClass,
  featuresServiceTitleClass,
  featuresServiceTextClass,
  cardArrowClass,
  galleryEmptyClass,
} from '../uiClasses'

const Service = async ({ title = "Our Services", intro }) => {
  const services = await getServiceTiles()
  const { appearance } = await getSettings()
  const opt = appearance.sections.services

  return (
    <section className={SECTION_BG[opt.bg] || SECTION_BG.gradient}>
      <SectionTitle align={opt.align}>{title}</SectionTitle>
      {intro && <p className={sectionIntroClass}>{intro}</p>}
      <div className={servicePageClass}>
        <div className={serviceBoxClass}>
          {services.length === 0 && (
            <p className={galleryEmptyClass}>Services coming soon.</p>
          )}
          {services.map((service) => (
            <Link href={`/${service.href}`} key={service._id} className="block h-full no-underline">
              <article className={`group ${featuresServiceClass}`}>
                <img src={service.icon} alt={service.title} className={featuresServiceImgClass} />
                <h5 className={featuresServiceTitleClass}>{service.title}</h5>
                <p className={featuresServiceTextClass}>{service.description}</p>
                <span className={cardArrowClass}>Explore <span aria-hidden>→</span></span>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Service
