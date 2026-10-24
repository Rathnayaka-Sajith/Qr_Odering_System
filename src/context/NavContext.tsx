'use client';

import { createContext, useContext } from 'react';

interface NavContextType {
  collapseNav: () => void;
  restoreNav: () => void;
}

export const NavContext = createContext<NavContextType>({
  collapseNav: () => {},
  restoreNav: () => {},
});

export const useNav = () => useContext(NavContext);
