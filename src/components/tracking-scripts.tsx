import Script from "next/script"

type Props = {
  metaPixelId?: string
  gaMeasurementId?: string
  tiktokPixelId?: string
}

/**
 * Loads optional marketing/analytics pixels strictly when valid IDs are saved in Admin -> Settings.
 * Inputs are strictly pattern-validated before embedding so untrusted script injection is impossible.
 */
export function TrackingScripts({ metaPixelId = "", gaMeasurementId = "", tiktokPixelId = "" }: Props) {
  const fb = /^\d{8,24}$/.test(metaPixelId.trim()) ? metaPixelId.trim() : ""
  const ga = /^G-[A-Z0-9]{4,20}$/i.test(gaMeasurementId.trim()) ? gaMeasurementId.trim().toUpperCase() : ""
  const tt = /^[A-Z0-9]{8,30}$/i.test(tiktokPixelId.trim()) ? tiktokPixelId.trim() : ""

  return (
    <>
      {fb ? (
        <Script id="handyo-meta-pixel" strategy="afterInteractive">{`
          !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
          n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init','${fb}');fbq('track','PageView');
        `}</Script>
      ) : null}
      {ga ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="handyo-ga4" strategy="afterInteractive">{`
            window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
            gtag('js',new Date());gtag('config','${ga}');
          `}</Script>
        </>
      ) : null}
      {tt ? (
        <Script id="handyo-tt-pixel" strategy="afterInteractive">{`
          !function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];
          ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];
          ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
          for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
          ttq.load=function(e){var i="https://analytics.tiktok.com/i18n/pixel/events.js";
          var n=d.createElement("script");n.type="text/javascript";n.async=!0;n.src=i+"?sdkid="+e+"&lib="+t;
          var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(n,a)};
          ttq.load('${tt}');ttq.page();}(window,document,'ttq');
        `}</Script>
      ) : null}
    </>
  )
}
