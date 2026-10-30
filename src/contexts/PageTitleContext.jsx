import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const EMPTY = { title: null, backTo: null, icon: null, subtitle: null, rightAction: null, titleTrailing: null };

const PageTitleContext = createContext({
  ...EMPTY,
  setTitle: () => {},
  setPage: () => {},
  clear: () => {},
});

export function PageTitleProvider({ children }) {
  const [state, setState] = useState(EMPTY);

  const setPage = useCallback((next) => setState({ ...EMPTY, ...(next || {}) }), []);
  const clear = useCallback(() => setState(EMPTY), []);
  const setTitle = useCallback((t) => setState({ ...EMPTY, title: t }), []);

  return (
    <PageTitleContext.Provider value={{ ...state, setTitle, setPage, clear }}>
      {children}
    </PageTitleContext.Provider>
  );
}

export function usePageTitle() {
  return useContext(PageTitleContext);
}

/**
 * Set a custom page title (and optional back link, icon, subtitle, right action).
 * Clears on unmount.
 *   useSetPageTitle({ title: 'Mandarin Basics', backTo: '/learn', icon: '🇨🇳' });
 *   useSetPageTitle({ title: 'All courses', subtitle: '6 available', rightAction: <Btn/> });
 */
export function useSetPageTitle(value) {
  const { setPage, clear } = usePageTitle();
  const { title, backTo, icon, subtitle, rightAction, titleTrailing } = value || {};

  useEffect(() => {
    if (!title && !backTo && !icon && !subtitle && !rightAction && !titleTrailing) {
      clear();
      return undefined;
    }
    setPage({
      title: title || null,
      backTo: backTo || null,
      icon: icon || null,
      subtitle: subtitle || null,
      rightAction: rightAction || null,
      titleTrailing: titleTrailing || null,
    });
    return () => clear();
  }, [title, backTo, icon, subtitle, rightAction, titleTrailing, setPage, clear]);
}
