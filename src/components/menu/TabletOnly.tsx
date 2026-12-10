'use client';

import { styled } from '@mui/material/styles';
import { tabletShellMediaQuery } from '@/components/shell/shell-metrics';

// O par do `PhoneOnly`: o formato é escolhido por CSS, para os dois lados estarem no HTML do servidor e a hidratação não remontar.
const TabletOnly = styled('div')({
  display: 'none',
  [`@media ${tabletShellMediaQuery}`]: {
    display: 'block',
  },
});

export default TabletOnly;
