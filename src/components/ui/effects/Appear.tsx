import { type ReactElement, type ReactNode, useRef } from 'react';
import { CSSTransition, TransitionGroup } from 'react-transition-group';

interface IProps {
  children: ReactNode;
  transitionName?: string;
  className?: string;
  transitionAppear?: boolean;
  transitionLeave?: boolean;
  transitionAppearTimeout?: number;
  transitionEnterTimeout?: number;
  transitionLeaveTimeout?: number;
}

const Appear = ({
  children,
  transitionName = 'fadeIn',
  className = '',
  transitionAppear = true,
  transitionLeave = true,
  transitionAppearTimeout = 1500,
  transitionEnterTimeout = 1500,
  transitionLeaveTimeout = 1500,
}: IProps): ReactElement | null => {
  const nodeRef = useRef<HTMLDivElement>(null);

  return (
    <TransitionGroup component={null}>
      <CSSTransition
        nodeRef={nodeRef}
        classNames={transitionName || className}
        appear={transitionAppear}
        exit={transitionLeave}
        timeout={{
          enter: transitionEnterTimeout,
          appear: transitionAppearTimeout,
          exit: transitionLeaveTimeout,
        }}
      >
        <div ref={nodeRef} className="appear-host">
          {children}
        </div>
      </CSSTransition>
    </TransitionGroup>
  );
};

export default Appear;
