import React from 'react';
import Head from 'next/head';
import Index from 'src/components/index/Index';
import axios from 'axios';
import { GetStaticProps, NextPage } from 'next';
import { Restaurant } from 'src/types/restaurant';
import { Branding, createBranding } from 'src/branding/branding';
import { fetchApp } from 'src/services/app';

type IndexPageProps = {
  restaurant: Restaurant;
  branding: Branding;
};

const IndexPage: NextPage<IndexPageProps> = ({ restaurant, branding }) => {
  return (
    <>
      <Head>
        <title>{branding.title ?? ''}</title>
        <meta name="keywords" content={restaurant.keywords} />
        <meta name="description" content={branding.description ?? ''} />
        <meta property="og:locale" content="pt_BR" />
        {branding.siteUrl && <meta property="og:url" content={branding.siteUrl} />}
        <meta property="og:title" content={branding.title ?? ''} />
        <meta property="og:site_name" content={branding.title ?? ''} />
        <meta property="og:description" content={branding.description ?? ''} />
        {branding.logoUrl && <meta property="og:image" content={branding.logoUrl} />}
      </Head>
      <Index />
    </>
  );
};

export const getStaticProps: GetStaticProps<IndexPageProps> = async () => {
  const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API,
    headers: {
      'x-restaurant-id': process.env.NEXT_PUBLIC_RESTAURANT_UUID,
    },
  });

  const [response, app] = await Promise.all([api.get<Restaurant>('/restaurants'), fetchApp(api)]);

  return {
    props: {
      restaurant: response.data,
      branding: createBranding(app, response.data),
    },
    revalidate: 60,
  };
};

export default IndexPage;
