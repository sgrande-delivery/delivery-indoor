import React from 'react';
import { makeStyles, Theme } from '@material-ui/core/styles';
import { useSelector } from 'src/store/redux/selector';

const STATUS_LABEL = 'Fora do ar';
const TITLE_SUFFIX = 'está temporariamente fora do ar';
const FALLBACK_TITLE = 'Estamos temporariamente fora do ar';
const BODY = 'Não estamos recebendo pedidos pelo app no momento. Chame o garçom para pedir ou fechar a conta.';
const POWERED_BY = 'powered by SGrande Delivery';
const DESKTOP_MEDIA_QUERY = '@media (min-width: 1024px)';

const useStyles = makeStyles((theme: Theme) => ({
  // O global.css trava html, body e #__next em `overflow: hidden`: a raiz mede o #__next e é ela quem rola.
  root: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflowY: 'auto',
    backgroundColor: theme.palette.background.default,
    color: theme.palette.text.primary,
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    margin: 'auto',
    gap: 14,
    padding: '40px 32px',
    textAlign: 'center',
    [DESKTOP_MEDIA_QUERY]: {
      gap: 16,
      padding: 40,
    },
  },
  // `content-box` porque o CssBaseline põe tudo em `border-box`, e o 84 do desenho é a imagem dentro do anel de 2.
  logo: {
    boxSizing: 'content-box',
    width: 84,
    height: 84,
    borderRadius: '50%',
    border: `2px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.paper,
    overflow: 'hidden',
    filter: 'grayscale(1)',
    opacity: 0.7,
    [DESKTOP_MEDIA_QUERY]: {
      width: 96,
      height: 96,
    },
  },
  logoImage: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  status: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    padding: '6px 12px',
    borderRadius: 999,
    backgroundColor: theme.palette.grey[200],
    color: theme.palette.text.secondary,
    fontSize: 11,
    fontWeight: 700,
    lineHeight: 1,
    letterSpacing: '.04em',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  },
  statusDot: {
    flexShrink: 0,
    width: 8,
    height: 8,
    borderRadius: '50%',
    backgroundColor: theme.palette.text.secondary,
  },
  title: {
    margin: 0,
    fontSize: 26,
    fontWeight: 700,
    lineHeight: 1.1,
    // o nome do tenant varia, e um `<br>` fixo erraria; o balanceamento evita a palavra sozinha na última linha
    textWrap: 'balance',
    color: theme.palette.text.primary,
    [DESKTOP_MEDIA_QUERY]: {
      fontSize: 36,
    },
  },
  body: {
    margin: 0,
    maxWidth: 270,
    fontSize: 14,
    lineHeight: 1.5,
    // equilibra as linhas: sem isso a última fica com uma palavra só ("conta.") no degrau de 1024
    textWrap: 'balance',
    color: theme.palette.text.secondary,
    [DESKTOP_MEDIA_QUERY]: {
      maxWidth: 420,
      fontSize: 15,
    },
  },
  footer: {
    position: 'absolute',
    bottom: 28,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 11,
    color: theme.palette.text.secondary,
    [DESKTOP_MEDIA_QUERY]: {
      fontSize: 12,
    },
  },
}));

const AppOffline: React.FC = () => {
  const classes = useStyles();
  const branding = useSelector(state => state.branding);
  const title = branding?.title;
  const logoUrl = branding?.logoUrl;

  return (
    <main className={classes.root}>
      <div className={classes.content}>
        {logoUrl && (
          <div className={classes.logo}>
            <img src={logoUrl} alt="" className={classes.logoImage} />
          </div>
        )}
        <span className={classes.status}>
          <span className={classes.statusDot} aria-hidden="true" />
          {STATUS_LABEL}
        </span>
        <h1 className={classes.title}>{title ? `${title} ${TITLE_SUFFIX}` : FALLBACK_TITLE}</h1>
        <p className={classes.body}>{BODY}</p>
      </div>
      <div className={classes.footer}>{POWERED_BY}</div>
    </main>
  );
};

export default AppOffline;
