import { createContext } from "react";

/** How much arrived on each page since it was last open. Only counted while sound is on, as what the sound was about. */
export type News = Partial<Record<"alarms" | "csvDownloads" | "archive", number>>;

/** Set by the console shell, counted by `ConsoleAlerts`, shown in the rail. */
export const NewsContext = createContext<News>({});
