import * as ReactDOM from 'react-dom';

// react-sortable-hoc 2.0.0 still calls findDOMNode. React 18 warns on that
// call. The replacement walks the same component tree and returns the host
// node the sortable list already expects.
const HOST_COMPONENT = 5;
const HOST_TEXT = 6;

type FiberNode = {
  tag: number;
  stateNode: unknown;
  child: FiberNode | null;
  sibling: FiberNode | null;
  return: FiberNode | null;
};

type FindDOMNode = (
  instance: Element | Text | object | null | undefined,
) => Element | Text | null;

const isDomNode = (value: object): value is Element | Text =>
  'nodeType' in value &&
  ((value as Node).nodeType === Node.ELEMENT_NODE ||
    (value as Node).nodeType === Node.TEXT_NODE);

const hostNodeFromInstance = (instance: object): Element | Text | null => {
  const fiber = (instance as { _reactInternals?: FiberNode })._reactInternals;
  if (!fiber) {
    return null;
  }

  let node: FiberNode | null = fiber;
  while (node) {
    if (
      (node.tag === HOST_COMPONENT || node.tag === HOST_TEXT) &&
      (node.stateNode instanceof Element || node.stateNode instanceof Text)
    ) {
      return node.stateNode;
    }

    if (node.child) {
      node = node.child;
    } else {
      while (node && node !== fiber && !node.sibling) {
        node = node.return;
      }
      if (!node || node === fiber) {
        return null;
      }
      node = node.sibling;
    }
  }

  return null;
};

export const installSortableHostLookup = (): void => {
  const reactDom = ReactDOM as { findDOMNode: FindDOMNode };
  const original = reactDom.findDOMNode.bind(reactDom);
  reactDom.findDOMNode = instance => {
    if (!instance || typeof instance !== 'object') {
      return null;
    }
    if (isDomNode(instance)) {
      return instance;
    }
    return hostNodeFromInstance(instance) ?? original(instance);
  };
};

installSortableHostLookup();
