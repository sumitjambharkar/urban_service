// Default site settings. These mirror the content that used to be hard-coded,
// so the public site looks identical until something is changed in the admin.
export const DEFAULT_SETTINGS = {
  general: {
    siteName: "Chandelite",
    tagline: "Premium Chandelier & Home Cleaning Services",
    siteUrl: "https://chandelite.in",
    logoText: "Chandelite",
    logoUrl: "",
    favicon: "/icon.svg",
    phone: "+91 8097489471",
    whatsapp: "918097489471",
    email: "support@chandelite.in",
    notificationEmail: "steynkoli08@gmail.com",
    streetAddress: "Andheri West",
    city: "Mumbai",
    region: "Maharashtra",
    country: "IN",
    openingHours: "Monday - Sunday: 10am - 8pm",
    openingHoursShort: "10.00 am to 08.00 pm",
    openingHoursSchema: "Mo-Su 10:00-20:00",
    copyright: "CHANDELITE — ALL OVER INDIA.",
  },
  seo: {
    defaultTitle: "Chandelite | Premium Chandelier & Home Cleaning Services",
    defaultDescription:
      "Chandelite is a professional home services company offering chandelier cleaning, deep home cleaning, water tank cleaning, house painting and more across India. The customer is the king and we are the servant.",
    ogImage: "/icon.svg",
    twitterHandle: "",
    googleVerification: "H51ghbt3Cv1komaELnRrkuUxrigBjWq8AQIqmDs_xZ4",
    bingVerification: "",
    siteIndexable: true,
    robotsTxtExtra: "",
    sitemapPosts: true,
    sitemapServices: true,
    sitemapPages: true,
    localBusinessSchema: true,
    businessType: "HomeAndConstructionBusiness",
    pages: {
      home: { title: "", description: "", ogImage: "", noindex: false },
      about: {
        title: "About Us - Who We Are & What We Stand For | Chandelite",
        description:
          "Chandelite is a professional home services company offering chandelier cleaning, home cleaning, painting and more across India since 2018.",
        ogImage: "",
        noindex: false,
      },
      services: {
        title: "Services | Sustainable Cleaning Solutions by Chandelite",
        description:
          "Explore Chandelite's professional cleaning, painting and home services, combining eco-friendly techniques and sustainable practices to ensure spotless spaces and a healthier environment.",
        ogImage: "",
        noindex: false,
      },
      service: {
        title: "Service Posts | Chandelite",
        description: "Guides and details about Chandelite services.",
        ogImage: "",
        noindex: false,
      },
      blog: {
        title: "Blog | Chandelite",
        description: "Tips, guides and news about cleaning, painting and home care from Chandelite.",
        ogImage: "",
        noindex: false,
      },
      gallery: {
        title: "Gallery - Chandelite Work Showcase",
        description:
          "Explore the Chandelite gallery, showcasing our chandelier, home cleaning and painting work across India.",
        ogImage: "",
        noindex: false,
      },
      contact: {
        title: "Contact Us - Get in Touch Today | Chandelite",
        description:
          "Get in touch with Chandelite for chandelier cleaning, home cleaning, painting and other home services. Call +91 8097489471 or email support@chandelite.in.",
        ogImage: "",
        noindex: false,
      },
    },
  },
  social: {
    facebook: "https://www.facebook.com/cleannation00",
    instagram: "https://www.instagram.com/star_home_interior/",
    youtube: "https://www.youtube.com/@clean-nation6703",
    twitter: "",
    linkedin: "",
  },
  scripts: {
    gaId: "G-HPXHH3B1BZ",
    gtmId: "",
    fbPixelId: "",
    headCode: "",
    bodyStartCode: "",
    footerCode: "",
  },
  home: {
    sectionOrder: ["hero", "services", "about", "gallery", "contact"],
    hidden: [],
    hero: {
      eyebrow: "Fast & Efficient",
      title: "Trusted Chandelier & Home Cleaning Services.",
      text: "From sparkling chandeliers to spotless homes, Chandelite brings skilled professionals and eco-friendly methods to every corner of your space.",
      image:
        "https://res.cloudinary.com/dclgpfheh/image/upload/v1733856748/Leonardo_Phoenix_a_sleek_and_modern_home_interior_with_a_brigh_0_xfw7ag.png",
      primaryLabel: "Get A Free Quote",
      primaryLink: "/service",
      secondaryLabel: "Call +91 8097489471",
      secondaryLink: "tel:+918097489471",
      badges: ["Verified Professionals", "Eco-Friendly Methods", "On-Time Service"],
    },
    servicesTitle: "Our Services",
    galleryTitle: "Our Gallery",
    galleryCount: 8,
    about: {
      title: "About Us",
      eyebrow: "Who We Are",
      heading: "Professional Cleaning, Painting & Home Services",
      lead: "Chandelite is a professional home services company delivering all-round cleaning, painting and interior solutions across India at honest prices. The customer is the king, and we are the servant.",
      paragraphs: [
        "Our goal has been to establish new benchmarks for quality in the home services sector from the beginning. At every turn, we strive to go above and beyond what our customers expect.",
        "Since we started in 2018, we have consistently provided excellent service. Achieving quality at a low cost is challenging, but we succeeded — and our team of skilled, dedicated professionals is committed to delivering the best results, every time.",
      ],
      image:
        "https://p.w3layouts.com/demos_new/template_demo/20-03-2021/cleanfreshly-liberty-demo_Free/1414300734/web/assets/images/ab1.jpg",
      imageAlt: "Chandelite cleaning team at work",
      features: [
        "Eco-friendly cleaning methods",
        "Skilled & background-verified staff",
        "Transparent, affordable pricing",
        "Serving customers since 2018",
      ],
      ctaLabel: "Get Quote",
      ctaLink: "https://api.whatsapp.com/send?phone=918097489471",
    },
    contact: {
      eyebrow: "Get In Touch",
      heading: "Professional Home & Chandelier Cleaning Services",
      text: "We specialize in delivering high-quality cleaning solutions tailored to your needs.",
      image:
        "https://p.w3layouts.com/demos_new/template_demo/20-03-2021/cleanfreshly-liberty-demo_Free/1414300734/web/assets/images/banner2.jpg",
      formTitle: "Send An Enquiry",
      buttonLabel: "Get Enquiry",
      successMessage: "Enquiry Sent Successfully",
    },
  },
  appearance: {
    colors: {
      accent: "#c9a24d",
      accentDark: "#a9812f",
      accentLight: "#e6cd8d",
      dark: "#0f1e35",
      dark2: "#16294a",
      darkDeep: "#0a1526",
      soft: "#faf8f3",
    },
    fonts: { heading: "playfair", body: "inter" },
    shape: { radius: "normal", cardStyle: "soft" },
    layout: { width: "normal", spacing: "normal", servicesColumns: 4 },
    header: { sticky: true, topBar: true, style: "glass", logoSize: "md" },
    footer: { bg: "darkDeep", align: "left" },
    sections: {
      hero: { align: "left", height: "md", overlay: 70 },
      services: { bg: "gradient", align: "center" },
      about: { bg: "white", align: "center", imageSide: "left" },
      gallery: { bg: "white", align: "center" },
    },
  },
  menus: {
    header: [
      { label: "Home", href: "/" },
      { label: "About", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Service", href: "/services" },
      { label: "Gallery", href: "/gallery" },
      { label: "Contact Us", href: "/contact" },
    ],
    footer: [
      {
        title: "Company",
        links: [
          { label: "Privacy Policy", href: "/" },
          { label: "Terms & Conditions", href: "/" },
          { label: "Cancellation & Refund Policy", href: "/" },
          { label: "Payment Method", href: "/" },
        ],
      },
      {
        title: "Support",
        links: [
          { label: "FAQs", href: "/" },
          { label: "Related Websites", href: "/" },
          { label: "Career", href: "/" },
          { label: "Review", href: "/" },
        ],
      },
    ],
    showSocialInFooter: true,
  },
};

export const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);
