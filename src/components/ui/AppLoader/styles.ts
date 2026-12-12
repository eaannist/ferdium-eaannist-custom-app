import type { Theme } from '../../../themes';

const sloganTransition = window?.matchMedia(
  '(prefers-reduced-motion: no-preference)',
)
  ? 'opacity 1s ease'
  : 'none';

export default (theme: Theme) => ({
  component: {
    color: theme.colorAppLoaderSpinner,
  },
  slogan: {
    display: 'block',
    opacity: 0,
    transition: sloganTransition,
    position: 'absolute',
    textAlign: 'center',
    width: '100%',
  },
  visible: {
    opacity: 1,
  },
});
