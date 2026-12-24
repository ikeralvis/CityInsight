/** Same thresholds as the legend. */
export const noiseColor = (db: number) => (db >= 65 ? '#b42318' : db >= 55 ? '#b45309' : '#15603a');
export const trafficColor = (occupancy: number) => (occupancy >= 20 ? '#b42318' : occupancy >= 8 ? '#b45309' : '#15603a');
