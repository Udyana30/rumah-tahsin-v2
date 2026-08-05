"use client"

import * as React from "react"
import Script from "next/script"

export function MetaPixel() {
  const [pixelId, setPixelId] = React.useState<string>("")

  React.useEffect(() => {
    fetch("/api/settings/marketing/public")
      .then((res) => res.json())
      .then((data) => {
        if (data?.enabled && data?.pixelId) {
          setPixelId(data.pixelId)
        }
      })
      .catch(() => {})
  }, [])

  if (!pixelId) return null

  return (
    <Script
      id="meta-pixel-script"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '${pixelId}');
          fbq('track', 'PageView');
        `,
      }}
    />
  )
}
