import { sectionTitleClass } from "../uiClasses";

// Section background options from Admin > Appearance
export const SECTION_BG = {
  white: "bg-white",
  cream: "bg-cream",
  gradient: "bg-gradient-to-b from-white via-cream/70 to-white",
};

// Heading that follows the per-section alignment setting (center | left)
export default function SectionTitle({ children, align = "center", className = "" }) {
  const left = align === "left";
  return (
    <h4
      className={`${sectionTitleClass} ${
        left ? "!text-left after:!ml-0 mx-auto max-w-container px-[6vw] max-md:px-[22px]" : ""
      } ${className}`}
    >
      {children}
    </h4>
  );
}
