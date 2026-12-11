import classnames from 'classnames';
import { observer } from 'mobx-react';
import { type CSSProperties, Component, type ReactNode } from 'react';
import withStyles, { type WithStylesProps } from 'react-jss';
import { buildServiceIconImageFilter } from '../../helpers/serviceIconStyle';
import type ServiceModel from '../../models/Service';

const styles = theme => ({
  root: {
    height: 'auto',
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: theme.serviceIcon.width,
  },
  isCustomIcon: {
    width: theme.serviceIcon.isCustom.width,
    border: theme.serviceIcon.isCustom.border,
    borderRadius: theme.serviceIcon.isCustom.borderRadius,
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
      style,
      service,
    } = this.props;

    const resolvedHue = iconHue ?? service.iconHue;
    const resolvedSaturation = iconSaturation ?? service.iconSaturation;
    const imageFilter = buildServiceIconImageFilter(
      resolvedHue,
      resolvedSaturation,
      service.isEnabled,
    );
    const imageStyle: CSSProperties | undefined = imageFilter
      ? { filter: imageFilter }
      : undefined;
    return (
      <div className={classnames([classes.root, className])} style={style}>
        <img
          src={service.icon}
          style={imageStyle}
          className={classnames([
            classes.icon,
            imageClassName,
            service.isEnabled ? null : classes.isDisabled,
            service.hasCustomIcon ? classes.isCustomIcon : null,
          ])}
          alt=""
        />
      </div>
    );
  }
}

export default withStyles(styles, { injectTheme: true })(ServiceIcon);
