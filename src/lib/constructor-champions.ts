/**
 * Constructors' champions by constructor id, up to 2026 (the title began in 1958).
 * Taken from the API's final standings, which list some teams under one id per
 * engine. Later seasons are added by champion-updates.ts.
 */
export const CONSTRUCTOR_CHAMPIONS: Record<string, number[]> = {
  vanwall: [1958],
  "cooper-climax": [1959, 1960],
  ferrari: [
    1961, 1964, 1975, 1976, 1977, 1979, 1982, 1983, 1999, 2000, 2001, 2002, 2003, 2004,
    2007, 2008,
  ],
  brm: [1962],
  "lotus-climax": [1963, 1965],
  "brabham-repco": [1966, 1967],
  "lotus-ford": [1968],
  "matra-ford": [1969],
  team_lotus: [1970, 1972, 1973, 1978],
  tyrrell: [1971],
  mclaren: [1974, 1984, 1985, 1988, 1989, 1990, 1991, 1998, 2024, 2025],
  williams: [1980, 1981, 1986, 1987, 1992, 1993, 1994, 1996, 1997],
  benetton: [1995],
  renault: [2005, 2006],
  brawn: [2009],
  red_bull: [2010, 2011, 2012, 2013, 2022, 2023],
  mercedes: [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2026],
};
