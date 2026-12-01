import Link from "next/link";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import EnergySavingsLeafOutlinedIcon from "@mui/icons-material/EnergySavingsLeafOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import { btnLargeClass, btnOutlineClass } from "../uiClasses";
import { getSettings } from "@/libs/settings";

const isExternal = (h = "") => /^(https?:|tel:|mailto:)/.test(h);
const CTA = ({ href, className, children }) =>
  isExternal(href) ? <a className={className} href={href}>{children}</a> : <Link className={className} href={href || "/"}>{children}</Link>;

const HEIGHTS = {
  sm: "min-h-[420px] max-md:min-h-[380px]",
  md: "min-h-[560px] max-md:min-h-[480px]",
  lg: "min-h-[700px] max-md:min-h-[560px]",
};

const Slider = async ({ hero }) => {
  const { appearance } = await getSettings();
  const opt = appearance.sections.hero;
  const center = opt.align === "center";
  const k = Math.max(20, Math.min(95, Number(opt.overlay) || 70)) / 70;
  const al = (x) => Math.min(1, +(x * k).toFixed(2));
  const overlay = center
    ? `linear-gradient(rgba(6, 13, 24, ${al(0.8)}), rgba(6, 13, 24, ${al(0.8)}))`
    : `linear-gradient(90deg, rgba(6, 13, 24, ${al(0.92)}) 0%, rgba(6, 13, 24, ${al(0.88)}) 40%, rgba(10, 21, 38, ${al(0.6)}) 65%, rgba(10, 21, 38, ${al(0.3)}) 100%)`;
  return (
    <div
      className={`relative z-0 flex w-full items-center bg-cover bg-center py-[60px] ${HEIGHTS[opt.height] || HEIGHTS.md} ${center ? "justify-center" : ""}`}
      style={{ backgroundImage: `${overlay}, url("${hero.image}")` }}
    >
      <div className={`relative max-w-[640px] px-[6vw] max-md:px-[22px] ${center ? "text-center" : "text-left"}`}>
        <h6 className="mb-4 inline-block rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 font-body text-[13px] font-bold uppercase tracking-[2.5px] text-gold [text-shadow:0_1px_10px_rgba(0,0,0,0.5)]">
          {hero.eyebrow}
        </h6>
        <h5 className="mb-[18px] font-heading text-[56px] font-bold leading-[1.15] text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.55)] max-md:text-[34px]">
          {hero.title}
        </h5>
        <p className={`mb-1.5 max-w-[520px] ${center ? "mx-auto" : ""} text-[17px] text-white/95 [text-shadow:0_1px_10px_rgba(0,0,0,0.5)]`}>
          {hero.text}
        </p>
        <div className={`mt-7 flex flex-wrap items-center gap-4 ${center ? "justify-center" : ""}`}>
          {hero.primaryLabel && <CTA className={btnLargeClass} href={hero.primaryLink}>{hero.primaryLabel}</CTA>}
          {hero.secondaryLabel && <CTA className={btnOutlineClass} href={hero.secondaryLink}>{hero.secondaryLabel}</CTA>}
        </div>
        <div className={`mt-10 flex flex-wrap gap-[22px] ${center ? "justify-center" : ""}`}>
          {(hero.badges || []).map((badge, i) => {
            const Icon = [VerifiedUserOutlinedIcon, EnergySavingsLeafOutlinedIcon, ScheduleOutlinedIcon][i % 3];
            return (
              <div key={badge + i} className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white/90 backdrop-blur-md">
                <Icon className="!text-[20px] text-gold" />
                {badge}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Slider;
