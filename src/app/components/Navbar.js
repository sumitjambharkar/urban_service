"use client"
import Link from "next/link";
import { useState } from 'react';
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import WbIncandescentIcon from "@mui/icons-material/WbIncandescent";
import CallIcon from "@mui/icons-material/Call";

const navLinkClass =
  "block bg-transparent text-[15px] font-semibold capitalize leading-[26px] text-ink/90 no-underline transition-colors duration-200 hover:text-gold-dark max-sm:w-full max-sm:py-4 max-sm:text-white/[0.92] max-sm:hover:text-gold";
const navLiClass = "max-sm:w-full max-sm:border-b max-sm:border-white/[0.08]";

const LOGO = {
  sm: { text: "text-[22px]", img: "h-7", icon: "!text-[22px]" },
  md: { text: "text-[27px]", img: "h-9", icon: "!text-[26px]" },
  lg: { text: "text-[32px]", img: "h-12", icon: "!text-[32px]" },
};

function Navbar({ general, menu = [], header = {} }) {
  const logo = LOGO[header.logoSize] || LOGO.md;
  const sticky = header.sticky !== false;
  const glass = header.style !== "solid";

  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleDrawer = () => {
    setDrawerOpen(!drawerOpen);
  };

  return (
    <div className={`${sticky ? "sticky top-0" : "relative"} z-30 flex w-full flex-wrap items-center justify-between gap-y-2 border-b border-border/60 px-12 py-3.5 shadow-[0_6px_24px_-12px_rgba(15,30,53,0.18)] max-lg:px-5`}>
      {/* Background lives on its own layer: backdrop-filter on the bar itself would trap the fixed mobile drawer */}
      <span aria-hidden className={`absolute inset-0 -z-10 ${glass ? "bg-white/85 backdrop-blur-xl" : "bg-white"}`} />
      <div>
        <div className="flex items-center gap-2.5">
          <h1>
            <Link href="/" className={`inline-flex items-center gap-2 ${logo.text} font-bold tracking-[0.2px] text-navy no-underline font-heading`}>
              {general?.logoUrl ? (
                <img src={general.logoUrl} alt={general.siteName} className={`${logo.img} w-auto`} />
              ) : (
                <WbIncandescentIcon className={`${logo.icon} text-gold`} />
              )}
              {general?.logoText || general?.siteName}
            </Link>
          </h1>
        </div>
      </div>
      <div
        id="appDrawer"
        className={`flex list-none items-center gap-x-[30px] max-sm:fixed max-sm:top-0 max-sm:z-40 max-sm:h-screen max-sm:w-[78%] max-sm:max-w-[320px] max-sm:flex-col max-sm:items-start max-sm:gap-x-0 max-sm:gap-y-1.5 max-sm:overflow-y-auto max-sm:bg-navy-deep max-sm:px-8 max-sm:pb-[30px] max-sm:pt-[100px] max-sm:transition-[left] max-sm:duration-300 max-sm:ease-in-out ${drawerOpen ? 'max-sm:left-0' : 'max-sm:-left-full'}`}
      >
        {menu.map((item, i) => (
          <li className={navLiClass} key={`${item.href}-${i}`}>
            <Link onClick={toggleDrawer} href={item.href || "/"} className={navLinkClass}
              {...(item.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {item.label}
            </Link>
          </li>
        ))}
      </div>
      <div className="flex items-center gap-[18px]">
        <a
          href={`tel:${(general?.phone || "").replace(/[^\d+]/g, "")}`}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-navy to-navy-2 px-[22px] py-[11px] text-sm font-bold text-white no-underline shadow-s transition-all duration-300 hover:-translate-y-0.5 hover:shadow-m max-lg:rounded-full max-lg:p-3"
        >
          <CallIcon fontSize="small" className="!text-[18px]" />
          <span className="max-lg:hidden">{general?.phone}</span>
        </a>
        <ul className="hidden max-sm:z-50 max-sm:block">
          <div style={{cursor:"pointer"}} onClick={toggleDrawer} className="text-navy">
            {drawerOpen? (
                  <CloseIcon fontSize="large" />
                ) : (
                  <MenuIcon  fontSize="large"/>
                )}

          </div>
        </ul>
      </div>
    </div>
  );
}

export default Navbar;
