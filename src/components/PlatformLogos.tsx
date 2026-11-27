export type PlatformBrand =
  | "meesho"
  | "flipkart"
  | "amazon"
  | "myntra"
  | "shopsy"
  | "shopify"
  | "woocommerce";

export function PlatformLogo({
  brand,
  className = "h-6 w-auto",
}: {
  brand: PlatformBrand;
  className?: string;
}) {
  switch (brand) {
    case "meesho":
      return (
        <svg viewBox="0 0 132 34" className={className} role="img" aria-label="Meesho">
          <rect x="2" y="5" width="24" height="24" rx="7" fill="#570d48" />
          <path
            d="M7 22v-7.2c0-2 1.3-3.3 3-3.3 1.3 0 2.3.7 2.8 1.9.6-1.2 1.6-1.9 3-1.9 1.8 0 3 1.3 3 3.3V22h-2.5v-6.7c0-.9-.5-1.5-1.3-1.5-.8 0-1.4.6-1.4 1.5V22h-2.4v-6.7c0-.9-.5-1.5-1.3-1.5-.8 0-1.4.6-1.4 1.5V22H7Z"
            fill="#f43397"
          />
          <text
            x="33"
            y="24"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="800"
            fontSize="20"
            letterSpacing="-0.5"
            fill="#570d48"
          >
            meesho
          </text>
        </svg>
      );

    case "flipkart":
      return (
        <svg viewBox="0 0 136 34" className={className} role="img" aria-label="Flipkart">
          <text
            x="2"
            y="23"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="800"
            fontStyle="italic"
            fontSize="21"
            letterSpacing="-0.4"
            fill="#1f6ae1"
          >
            Flipkart
          </text>
          <g transform="translate(103 4)">
            <rect x="0" y="3" width="24" height="23" rx="5" fill="#ffe500" stroke="#f59e0b" strokeWidth="0.6" />
            <path d="M8 5a4 4 0 0 1 8 0" fill="none" stroke="#1f6ae1" strokeWidth="2.1" strokeLinecap="round" />
            <path
              d="M15.4 9.5h-2.1c-.8 0-1.1.4-1.1 1.1v1.4h2.8l-.4 2.7h-2.4V22H9.3v-7.3H7.6V12h1.7v-1.6c0-2.1 1.2-3.4 3.5-3.4 1 0 2 .2 2.6.3v2.2Z"
              fill="#1f6ae1"
            />
          </g>
        </svg>
      );

    case "amazon":
      return (
        <svg viewBox="0 0 130 36" className={className} role="img" aria-label="Amazon India">
          <text
            x="4"
            y="21"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="800"
            fontSize="22"
            letterSpacing="-0.7"
            fill="#0f172a"
          >
            amazon
          </text>
          <text
            x="92"
            y="21"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="700"
            fontSize="13"
            fill="#475569"
          >
            .in
          </text>
          <path
            d="M14 25.5c16 8.2 38 8.4 55 0.5"
            fill="none"
            stroke="#ff9900"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M64.5 23.8l6.2 1.1-2.5 5.6"
            fill="none"
            stroke="#ff9900"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "myntra":
      return (
        <svg viewBox="0 0 124 34" className={className} role="img" aria-label="Myntra">
          <g transform="translate(2 4)">
            <path d="M2 22L8 4l7 11-5 7H2Z" fill="#ff3f6c" />
            <path d="M8 4l7 11 4-6-5-5H8Z" fill="#f16521" />
            <path d="M15 15l7-11 6 18h-7l-3-6-3-1Z" fill="#e72744" />
            <path d="M22 4l-7 11 3 1 4-12Z" fill="#fbb03b" />
          </g>
          <text
            x="38"
            y="23"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="800"
            fontSize="19"
            letterSpacing="-0.3"
            fill="#1e293b"
          >
            Myntra
          </text>
        </svg>
      );

    case "shopsy":
      return (
        <svg viewBox="0 0 124 34" className={className} role="img" aria-label="Shopsy">
          <rect x="2" y="5" width="24" height="24" rx="7" fill="#7c3aed" />
          <path
            d="M17.8 13.3c-.7-.8-1.9-1.2-3.4-1.2-1.8 0-3 .8-3 2 0 1.4 1.4 1.8 3.2 2.2 2.6.5 4.2 1.3 4.2 3.5 0 2.3-2 3.7-4.8 3.7-2 0-3.7-.7-4.8-1.9l1.6-1.8c.9.9 2 1.4 3.3 1.4 1.4 0 2.3-.5 2.3-1.4 0-1-.9-1.4-2.8-1.8-2.6-.5-4.5-1.3-4.5-3.6 0-2.4 2-3.9 4.9-3.9 1.9 0 3.5.6 4.6 1.6l-.8 1.2Z"
            fill="#ffe500"
          />
          <text
            x="33"
            y="23"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="800"
            fontSize="19"
            letterSpacing="-0.3"
            fill="#5b21b6"
          >
            Shopsy
          </text>
        </svg>
      );

    case "shopify":
      return (
        <svg viewBox="0 0 132 34" className={className} role="img" aria-label="Shopify">
          <g transform="translate(3 3)">
            <path d="M4 9l19-2 3 20-19 2-3-20Z" fill="#95bf47" />
            <path d="M23 7l3 20-7 .8V6.2l4 .8Z" fill="#5e8e3e" />
            <path d="M10 8a3.8 3.8 0 0 1 7.4-.8" fill="none" stroke="#365314" strokeWidth="1.9" strokeLinecap="round" />
            <path
              d="M16.6 14.3c-.6-.4-1.3-.6-2.1-.6-1.2 0-2 .6-2 1.4 0 1 .9 1.3 2.1 1.6 1.8.4 2.8 1.1 2.8 2.6 0 1.7-1.4 2.8-3.4 2.8-1.4 0-2.6-.4-3.4-1.2l.9-1.5c.7.6 1.5 1 2.4 1 1 0 1.6-.4 1.6-1 0-.7-.6-1-1.9-1.3-1.8-.4-3-1-3-2.6 0-1.8 1.4-2.9 3.4-2.9 1.2 0 2.3.4 3 .9l-.5 1.6Z"
              fill="#ffffff"
            />
          </g>
          <text
            x="35"
            y="23"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="800"
            fontSize="19"
            letterSpacing="-0.4"
            fill="#111827"
          >
            shopify
          </text>
        </svg>
      );

    case "woocommerce":
      return (
        <svg viewBox="0 0 118 34" className={className} role="img" aria-label="WooCommerce">
          <path
            d="M6 5h42a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H24l-6 4v-4H6a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5Z"
            fill="#7f54b3"
          />
          <text
            x="10"
            y="22"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="900"
            fontSize="15"
            fill="#ffffff"
          >
            Woo
          </text>
          <text
            x="59"
            y="23"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="700"
            fontSize="13.5"
            fill="#4c1d95"
          >
            Store
          </text>
        </svg>
      );
  }
}
