import { createContext, useContext } from "react";

export const ThemeContext = createContext({ theme: "light", toggleTheme: () => {} });
export const useTheme = () => useContext(ThemeContext);

/**
 * toast.success(msg) / toast.error(msg)
 * confirm({ title, body, confirmLabel, danger }) -> Promise<boolean>
 * prompt({ title, body, label, confirmLabel, danger }) -> Promise<string | null> (null = cancelled)
 */
export const FeedbackContext = createContext(null);
export const useFeedback = () => useContext(FeedbackContext);
