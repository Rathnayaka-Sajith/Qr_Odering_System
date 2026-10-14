'use client';

import { createContext, useContext } from 'react';

interface NavContextType {
  collapseNav: () => void;
}

export const NavContext = createContext<NavContextType>({
  collapseNav: () => {},
});

export const useNav = () => useContext(NavContext);
