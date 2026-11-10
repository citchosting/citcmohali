'use client';
// apps/web/src/components/layout/analytics.tsx
import React, { useEffect, useState } from 'react';
import Script from 'next/script';

interface AnalyticsProps {
  integrations?: {
    ga4Id?: string;
    gtmId?: string;
    metaPixelId?: string;
    clarityId?: string;
  };
}

export function Analytics({ integrations }: AnalyticsProps) {
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    const checkConsent = () => {
      const match = document.cookie.match(/(^| )citc_cookie_consent=([^;]+)/);
      if (match && match[2] === 'all') {
        setHasConsent(true);
      }
    };

    checkConsent();
    const interval = setInterval(checkConsent, 1500);
    return () => clearInterval(interval);
  }, []);

  if (!hasConsent || !integrations) return null;

  return (
    <>
      {/* Google Tag Manager / GA4 */}
      {integrations.ga4Id && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${integrations.ga4Id}`}
            strategy="lazyOnload"
          />
          <Script id="ga4-init" strategy="lazyOnload">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${integrations.ga4Id}', {
                page_path: window.location.pathname,
              });
            `}
          </Script>
        </>
      )}

      {/* Microsoft Clarity */}
      {integrations.clarityId && (
        <Script id="clarity-init" strategy="lazyOnload">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "${integrations.clarityId}");
          `}
        </Script>
      )}

      {/* Meta Pixel */}
      {integrations.metaPixelId && (
        <Script id="meta-pixel-init" strategy="lazyOnload">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${integrations.metaPixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}
    </>
  );
}

