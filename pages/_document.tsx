import React, { ReactElement } from 'react';
import Document, { Head, Main, NextScript, Html } from 'next/document';
import { ServerStyleSheets } from '@material-ui/core/styles';
import axios from 'axios';
import fs from 'fs';
import { captureBoardSessionTokenScript } from 'src/helpers/board-session-token-capture';
import { fetchApp } from 'src/services/app';
import { createBranding } from 'src/branding/branding';
import { PLATFORM_FAVICON_SRC } from 'src/branding/platform';
import { Restaurant } from 'src/types/restaurant';

type DocumentProps = {
  gaId: string;
  pixelId: string;
  themeColor: string;
  faviconUrl: string;
  googleLogin: boolean;
  facebookLogin: boolean;
  restaurantId: string;
};

export default class MyDocument extends Document<DocumentProps> {
  setGoogleTags(): { __html: string } {
    return {
      __html: `
      (function(i,s,o,g,r,a,m){i['GoogleAnalyticsObject']=r;i[r]=i[r]||function(){
        (i[r].q=i[r].q||[]).push(arguments)},i[r].l=1*new Date();a=s.createElement(o),
        m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
        })(window,document,'script','https://www.google-analytics.com/analytics.js','ga');
        ga('create', '${this.props.gaId}', 'auto');
        ga('send', 'pageview');
      `,
    };
  }

  setFacebookPixel(): { __html: string } {
    return {
      __html: `!function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', '${this.props.pixelId}');
      fbq('track', 'PageView');`,
    };
  }

  setFacebokScript(): { __html: string } {
    return {
      __html: `<img
        height="1"
        width="1"
        style={{ display: 'none' }}
        src='https://www.facebook.com/tr?id=${this.props.pixelId}&ev=PageView&noscript=1'
      />`,
    };
  }

  setGoogleAnalyticsTag(gaId: string): { __html: string } {
    return {
      __html: `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${gaId}');
      `,
    };
  }

  render(): ReactElement {
    const { themeColor, faviconUrl, gaId, pixelId, googleLogin, facebookLogin } = this.props;
    return (
      <Html lang="pt-BR">
        <Head>
          {/* Tem de ficar antes do gtag('config') e do fbq('track', 'PageView'), que leem a URL.
              Nenhum <script> pode entrar por next/head: o Next o renderiza antes dos filhos deste <Head>. */}
          <script dangerouslySetInnerHTML={{ __html: captureBoardSessionTokenScript }} />
          <link rel="icon" href={faviconUrl} />
          <link rel="manifest" href="/manifest.json" />
          {themeColor && <meta name="theme-color" content={themeColor} />}
          <link
            href="https://fonts.googleapis.com/css2?family=Poppins:wght@100;200;300;400;600;700&display=swap"
            rel="stylesheet"
          />

          <script async src={`https://www.googletagmanager.com/gtag/js?id=G-287R3N6K2F`} />
          <script dangerouslySetInnerHTML={this.setGoogleAnalyticsTag('G-287R3N6K2F')}></script>

          {gaId && (
            <>
              <script async src={`https://www.googletagmanager.com/gtag/js?id=${this.props.gaId}`} />
              <script dangerouslySetInnerHTML={this.setGoogleAnalyticsTag(this.props.gaId)}></script>
            </>
          )}

          {pixelId && (
            <>
              <script dangerouslySetInnerHTML={this.setFacebookPixel()}></script>
              <noscript>
                <img
                  height="1"
                  width="1"
                  style={{ display: 'none' }}
                  src={`https://www.facebook.com/tr?id=${this.props.pixelId}&ev=PageView&noscript=1`}
                />
              </noscript>
            </>
          )}
        </Head>
        <body>
          {facebookLogin && (
            <script
              async
              defer
              crossOrigin="anonymous"
              src="https://connect.facebook.net/pt_BR/sdk.js#xfbml=1&version=v5.0&appId=588242751734818&autoLogAppEvents=1"
            />
          )}
          {googleLogin && <script src="https://apis.google.com/js/platform.js" async defer />}
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

MyDocument.getInitialProps = async ctx => {
  const sheets = new ServerStyleSheets();
  const originalRenderPage = ctx.renderPage;

  ctx.renderPage = () =>
    originalRenderPage({
      enhanceApp: App => props => sheets.collect(<App {...props} />),
    });

  const initialProps = await Document.getInitialProps(ctx);

  const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API,
    headers: {
      'x-restaurant-id': process.env.NEXT_PUBLIC_RESTAURANT_UUID,
    },
  });

  const [response, app] = await Promise.all([
    api.get<Restaurant & { manifest?: unknown }>('restaurants'),
    fetchApp(api),
  ]);
  const { configs } = response.data;
  const branding = createBranding(app, response.data);

  // manifest.json for PWA
  const manifest = JSON.stringify({
    short_name: branding.title,
    name: branding.title,
    description: branding.description,
    lang: 'pt-BR',
    icons: branding.logoUrl ? [{ src: branding.logoUrl, sizes: '512x512', type: 'image/png' }] : [],
    start_url: '/',
    display: 'standalone',
    theme_color: branding.palette.primary,
    background_color: branding.palette.primary,
    gcm_sender_id: '103953800507',
  });

  // writing file manifest.json for PWA
  fs.writeFile(`public/manifest.json`, manifest, 'utf8', err => {
    if (err) {
      console.log(err);
    }
  });

  return {
    ...initialProps,
    themeColor: branding.palette.primary,
    faviconUrl: branding.logoUrl ?? PLATFORM_FAVICON_SRC,
    manifest: response.data.manifest,
    gaId: configs.google_analytics_id,
    pixelId: configs.facebook_pixel_id,
    googleLogin: configs.google_login,
    facebookLogin: configs.facebook_login,
    styles: [...React.Children.toArray(initialProps.styles), sheets.getStyleElement()],
  };
};
