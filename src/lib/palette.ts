/** Boje po distanci: ista boja za istu trku u svim grafikonima panela. */
export const RACE_COLORS = ['#194D2B', '#6BA13F', '#FFB81C', '#A8946B', '#1D5FA8', '#E4640F', '#7B5EA7', '#0F8A83']; // susedne boje su proverene i za daltoniste
export const raceColor = (i: number) => RACE_COLORS[((i % RACE_COLORS.length) + RACE_COLORS.length) % RACE_COLORS.length];
