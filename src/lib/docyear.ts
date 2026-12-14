/** True when the document name already carries a year or date (then no separate school-year chip is shown: the year appears once). */
export const docHasYear = (doc: string) => /(19|20)\d\d/.test(doc);
