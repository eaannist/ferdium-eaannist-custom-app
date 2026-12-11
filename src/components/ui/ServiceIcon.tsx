import classnames from 'classnames';
import { observer } from 'mobx-react';
import { type CSSProperties, Component, type ReactNode } from 'react';
import withStyles, { type WithStylesProps } from 'react-jss';
import {
  buildServiceIconImageFilter,
  buildServiceIconTintOverlayStyle,
} from '../../helpers/serviceIconStyle';
import type ServiceModel from '../../models/Service';

const styles = theme => ({
  root: {
    alignSelf: 'center',
    display: 'grid',
    height: 'auto',
    lineHeight: 0,
    width: 'fit-content',
  },
  icon: {
    display: 'block',
    gridArea: '1 / 1',
    height: 'auto',
    width: theme.serviceIcon.width,
  },
  isCustomIcon: {
    border: theme.serviceIcon.isCustom.border,
    borderRadius: theme.serviceIcon.isCustom.borderRadius,
    overflow: 'hidden',
  },
  isDisabled: {
    opacity: '.5',
  },
  letters: {
    position: 'absolute',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.55em',
    lineHeight: 1,
    textShadow: '0 0 3px rgba(0, 0, 0, 0.85)',
    pointerEvents: 'none',
    userSelect: 'none',
  },
});

interface IProps extends WithStylesProps<typeof styles> {
  service: ServiceModel;
  className?: string;
  imageClassName?: string;
  iconHue?: number;
  iconSaturation?: number;
  iconTint?: number;
  style?: CSSProperties;
}

@observer
class ServiceIcon extends Component<IProps> {
  render(): ReactNode {
    const {
      classes,
      className = '',
      imageClassName = '',
      iconHue,
      iconSaturation,
      iconTint,
      style,
      service,
    } = this.props;

    const resolvedHue = iconHue ?? service.iconHue;
    const resolvedSaturation = iconSaturation ?? service.iconSaturation;
    const resolvedTint = iconTint ?? service.iconTint;
    const imageFilter = buildServiceIconImageFilter(
      resolvedHue,
      resolvedSaturation,
      service.isEnabled,
    );
    const imageStyle: CSSProperties | undefined = imageFilter
      ? { filter: imageFilter }
      : undefined;
    const tintOverlay = buildServiceIconTintOverlayStyle(
      service.icon,
      resolvedHue,
      resolvedSaturation,
      resolvedTint,
    );
    const tintStyle =
      tintOverlay && !service.isEnabled
        ? { ...tintOverlay, filter: 'grayscale(100%)' }
        : tintOverlay;
    return (
      <div
        className={classnames([
          classes.root,
          className,
          service.hasCustomIcon ? classes.isCustomIcon : null,
        ])}
        style={style}
      >
        <img
          src={service.icon}
          style={imageStyle}
          className={classnames([
            classes.icon,
            imageClassName,
            service.isEnabled ? null : classes.isDisabled,
          ])}
          alt=""
        />
        {tintStyle ? <span style={tintStyle} /> : null}
      </div>
    );
  }
}

export default withStyles(styles, { injectTheme: true })(ServiceIcon);
