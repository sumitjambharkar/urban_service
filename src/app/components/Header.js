import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import CallIcon from "@mui/icons-material/Call";
import { telHref } from "@/libs/settings";

const infoLinkClass =
  "inline-block text-[13px] leading-normal text-white/85 no-underline transition-colors duration-200 hover:text-gold";
const infoIconClass = "!text-[17px] text-gold";

const Header = ({ general }) => {
  return (
    <section className="hidden md:flex flex-wrap items-center justify-between gap-x-0 gap-y-1.5 bg-navy-deep px-12 py-2.5 text-[13px] text-white">
      <div className="flex flex-wrap items-center justify-center gap-x-2.5">
        {general.openingHours && (
          <>
            <AccessTimeOutlinedIcon className={infoIconClass} />
            <li className="list-none">{general.openingHours}</li>
          </>
        )}
        {general.email && (
          <>
            <EmailOutlinedIcon className={infoIconClass} />
            <li className="list-none">
              <a href={`mailto:${general.email}`} className={infoLinkClass}>{general.email}</a>
            </li>
          </>
        )}
        {general.phone && (
          <>
            <CallIcon className={infoIconClass} />
            <li className="list-none">
              <a href={telHref(general.phone)} className={infoLinkClass}>{general.phone}</a>
            </li>
          </>
        )}
      </div>
    </section>
  );
};

export default Header;
