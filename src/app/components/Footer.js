import Link from "next/link";
import React from "react";
import { telHref } from "@/libs/settings";

const footerLinkClass = "text-white/[0.72] no-underline transition-colors duration-200 hover:text-gold";
const footerHeadingClass = "mb-[18px] font-body text-[15px] uppercase tracking-[1.2px] text-white";

const SOCIALS = [
  ["facebook", "Facebook"],
  ["instagram", "Instagram"],
  ["youtube", "YouTube"],
  ["twitter", "X (Twitter)"],
  ["linkedin", "LinkedIn"],
];

const FooterLink = ({ href, children }) =>
  /^(https?:|mailto:|tel:)/.test(href) ? (
    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className={footerLinkClass}>
      {children}
    </a>
  ) : (
    <Link href={href || "/"} className={footerLinkClass}>{children}</Link>
  );

const FOOTER_BG = { darkDeep: "bg-navy-deep", dark: "bg-navy", accent: "bg-gold-dark" };

const Footer = ({ general, menus, social, options = {} }) => {
  const center = options.align === "center";
  const socials = SOCIALS.filter(([key]) => social[key]);
  return (
    <section className={`mt-auto ${FOOTER_BG[options.bg] || FOOTER_BG.darkDeep} pt-[60px] text-white/[0.82] ${center ? "text-center" : ""}`}>
      <div className="mx-auto flex max-w-container flex-wrap justify-between gap-8 px-[6vw] pb-10 max-md:px-6 max-md:pb-[30px]">
        {menus.footer.map((col, i) => (
          <div className="w-60 flex-1 basis-[200px]" key={`${col.title}-${i}`}>
            <h6 className={footerHeadingClass}>{col.title}</h6>
            <ul className={`flex flex-col gap-3 ${center ? "items-center" : ""}`}>
              {(col.links || []).map((link, j) => (
                <li className="list-none text-sm" key={`${link.label}-${j}`}>
                  <FooterLink href={link.href}>{link.label}</FooterLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {menus.showSocialInFooter && socials.length > 0 && (
          <div className="w-60 flex-1 basis-[200px]">
            <h6 className={footerHeadingClass}>Follow Us</h6>
            <ul className={`flex flex-col gap-3 ${center ? "items-center" : ""}`}>
              {socials.map(([key, label]) => (
                <li className="list-none text-sm" key={key}>
                  <a target="_blank" rel="noopener noreferrer" href={social[key]} className={footerLinkClass}>{label}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="w-60 flex-1 basis-[200px]">
          <h6 className={footerHeadingClass}>Get In Touch</h6>
          <ul className={`flex flex-col gap-3 ${center ? "items-center" : ""}`}>
            {general.phone && (
              <li className="list-none text-sm">
                Phone: <a href={telHref(general.phone)} className={footerLinkClass}>{general.phone}</a>
              </li>
            )}
            {general.email && (
              <li className="list-none text-sm">
                Email: <a href={`mailto:${general.email}`} className={footerLinkClass}>{general.email}</a>
              </li>
            )}
            <li className="list-none text-[13px] leading-[1.6] text-white/60 mt-1.5">
              {[general.streetAddress, general.city, general.region].filter(Boolean).join(", ")}
            </li>
          </ul>
        </div>
      </div>
      <h6 className="border-t border-white/10 px-5 py-[22px] text-center text-[12.5px] font-medium tracking-[0.4px] text-white/55">
        &copy; {new Date().getFullYear()} {general.copyright}
      </h6>
    </section>
  );
};

export default Footer;
