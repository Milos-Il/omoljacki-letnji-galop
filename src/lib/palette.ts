/** Boje po distanci: ista boja za istu trku u svim grafikonima panela. */
export const RACE_COLORS = ['#194D2B', '#8DBB55', '#F59E0B', '#D6CBB0', '#347A40', '#E4640F', '#6B8E23', '#B8860B'];
export const raceColor = (i: number) => RACE_COLORS[((i % RACE_COLORS.length) + RACE_COLORS.length) % RACE_COLORS.length];
