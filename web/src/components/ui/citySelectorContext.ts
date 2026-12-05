import { createContext, useContext } from "react";

/** Permite que cualquier vista abra el selector de ciudades (p. ej. la cabecera móvil). */
export const CitySelectorContext = createContext<() => void>(() => {});
export const useOpenCitySelector = () => useContext(CitySelectorContext);
