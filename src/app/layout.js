import { Inter, Playfair_Display, Montserrat } from "next/font/google";
import { themeCss } from "@/libs/theme";
import "./globals.css";
import Navbar from "./components/Navbar";
import Header from "./components/Header";
import Footer from "./components/Footer";
import SiteChrome from "./components/SiteChrome";
import HeadCode from "./components/HeadCode";
import { getSettings, absoluteUrl } from "@/libs/settings";

const inter = Inter({ subsets: ["latin"], variable: "--f-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--f-playfair" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--f-montserrat" });

export async function generateMetadata() {
  const s = await getSettings();
  const { general, seo } = s;
  const image = absoluteUrl(s, seo.ogImage);
  const verification = {};
  if (seo.googleVerification) verification.google = seo.googleVerification;
  if (seo.bingVerification) verification.other = { "msvalidate.01": seo.bingVerification };
  return {
    metadataBase: new URL(general.siteUrl || "http://localhost:3000"),
    title: { default: seo.defaultTitle, template: `%s` },
    description: seo.defaultDescription,
    robots: { index: seo.siteIndexable !== false, follow: seo.siteIndexable !== false },
    icons: { icon: general.favicon || "/icon.svg" },
    verification,
    openGraph: {
      title: seo.defaultTitle,
      description: seo.defaultDescription,
      url: general.siteUrl,
      siteName: general.siteName,
      locale: "en_IN",
      type: "website",
      images: image ? [{ url: image, alt: general.siteName }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: seo.defaultTitle,
      description: seo.defaultDescription,
      site: seo.twitterHandle || undefined,
    },
  };
}

export default async function RootLayout({ children }) {
  const s = await getSettings();
  const { general, seo, social, scripts, appearance } = s;

  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": seo.businessType || "LocalBusiness",
    name: general.siteName,
    image: absoluteUrl(s, general.logoUrl || "/icon.svg"),
    url: general.siteUrl,
    telephone: general.phone,
    email: general.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: general.streetAddress,
      addressLocality: general.city,
      addressRegion: general.region,
      addressCountry: general.country,
    },
    openingHours: general.openingHoursSchema,
    sameAs: Object.values(social).filter(Boolean),
  };

  return (
    <html lang="en" className="h-full scroll-smooth">
      <head>
        <style id="theme-vars" dangerouslySetInnerHTML={{ __html: themeCss(appearance) }} />
        {seo.localBusinessSchema !== false && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }} />
        )}
        {scripts.gaId && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${scripts.gaId}`}></script>
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${scripts.gaId}');`,
              }}
            />
          </>
        )}
        {scripts.gtmId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${scripts.gtmId}');`,
            }}
          />
        )}
        {scripts.fbPixelId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${scripts.fbPixelId}');fbq('track','PageView');`,
            }}
          />
        )}
        <HeadCode html={scripts.headCode} idPrefix="head" />
      </head>
      <body className={`${inter.variable} ${playfair.variable} ${montserrat.variable} min-h-full flex flex-col font-body text-ink bg-white`}>
        <HeadCode html={scripts.bodyStartCode} idPrefix="body" />
        <SiteChrome
          top={
            <>
              {appearance.header.topBar !== false && <Header general={general} />}
              <Navbar general={general} menu={s.menus.header} header={appearance.header} />
            </>
          }
          bottom={<Footer general={general} menus={s.menus} social={social} options={appearance.footer} />}
        >
          {children}
        </SiteChrome>
        <HeadCode html={scripts.footerCode} idPrefix="foot" />
      </body>
    </html>
  );
}
