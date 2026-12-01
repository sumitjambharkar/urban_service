import React from 'react'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import SectionTitle, { SECTION_BG } from './SectionTitle'
import { getSettings } from '@/libs/settings'
import {
  aboutClass,
  aboutImgWrapClass,
  aboutImgFrameClass,
  aboutImgInnerClass,
  aboutLeftClass,
  subTitleClass,
  aboutSubTitleRowClass,
  aboutSubTitleRuleClass,
  hnyTitleClass,
  aboutLeadPClass,
  aboutFeaturesClass,
  aboutFeatureClass,
  aboutFeatureIconWrapClass,
  aboutFeatureIconClass,
  btnLargeClass,
} from '../uiClasses'

const bodyPClass = "mb-3 text-base leading-[1.7] text-ink-soft"

const About = async ({ about }) => {
  const { appearance } = await getSettings()
  const opt = appearance.sections.about
  return (
   <div className={SECTION_BG[opt.bg] || SECTION_BG.white}>
    <SectionTitle align={opt.align}>{about.title}</SectionTitle>
    <div className={`${aboutClass} ${opt.imageSide === "right" ? "flex-row-reverse" : ""}`}>
      <div className={aboutImgWrapClass}>
        <div className={aboutImgFrameClass}></div>
        <img src={about.image} alt={about.imageAlt || about.heading} className={aboutImgInnerClass} />
      </div>
      <div className={aboutLeftClass}>
        <div className={aboutSubTitleRowClass}>
          <span className={aboutSubTitleRuleClass}></span>
          <span className={subTitleClass}>{about.eyebrow}</span>
        </div>
        <h3 className={hnyTitleClass}>{about.heading}</h3>
        <p className={aboutLeadPClass}>{about.lead}</p>
        {(about.paragraphs || []).map((text, i) => (
          <p className={bodyPClass} key={i}>{text}</p>
        ))}
        <div className={aboutFeaturesClass}>
          {(about.features || []).map((feature) => (
            <div className={aboutFeatureClass} key={feature}>
              <span className={aboutFeatureIconWrapClass}>
                <CheckCircleOutlineIcon className={aboutFeatureIconClass} />
              </span>
              <span>{feature}</span>
            </div>
          ))}
        </div>
        {about.ctaLabel && (
          <div>
            <a className={btnLargeClass} href={about.ctaLink}>{about.ctaLabel}</a>
          </div>
        )}
      </div>
    </div>
   </div>
  )
}

export default About
