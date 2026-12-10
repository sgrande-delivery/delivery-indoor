import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { createBranding } from 'src/branding/branding';
import { createTheme } from 'src/helpers/createTheme';
import { moneyFormat } from 'src/helpers/numberFormat';
import { api } from 'src/services/api';
import { fetchApp } from 'src/services/app';
import { setBranding } from 'src/store/redux/modules/branding/actions';
import { setRestaurant } from 'src/store/redux/modules/restaurant/actions';
import { Restaurant } from 'src/types/restaurant';
import reactGA from 'react-ga';
import defaultTheme from '../theme';
import { Theme } from '@material-ui/core';

type UseFetchRestaurant = [Theme, boolean];

export function useFecthRestaurant(): UseFetchRestaurant {
  const dispatch = useDispatch();
  const [theme, setTheme] = useState(defaultTheme);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);

    const restaurantRequest = api
      .get<Restaurant>('/restaurants')
      .then(response => response.data)
      .catch(() => {
        console.log('Erro ao carregar os dados do restaurante');
        return null;
      });

    Promise.all([restaurantRequest, fetchApp(api)])
      .then(([restaurant, app]) => {
        const branding = createBranding(app, restaurant);

        dispatch(setBranding(branding));
        setTheme(createTheme(branding.palette.primary, branding.palette.secondary));

        if (restaurant) {
          const { configs } = restaurant;

          dispatch(
            setRestaurant({
              ...restaurant,
              configs: {
                ...restaurant.configs,
                formattedTax: moneyFormat(restaurant.configs.tax_value),
                formattedOrderMinimumValue: moneyFormat(restaurant.configs.order_minimum_value),
              },
            })
          );

          if (configs.google_analytics_id) {
            reactGA.initialize(restaurant.configs.google_analytics_id);
            reactGA.set({ page: window.location.pathname });
            reactGA.pageview(window.location.pathname);
          }
        }
      })
      .catch(() => {
        console.log('Erro ao carregar os dados do restaurante');
      })
      .finally(() => {
        setLoading(false);
        document.body.classList.add('zoom');
      });
  }, [dispatch]);

  return [theme, loading];
}
