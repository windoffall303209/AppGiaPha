declare module 'lunar-javascript' {
  const lunarJavascript: {
    Solar: {
      fromYmd(year: number, month: number, day: number): {
        getLunar(): { getDay(): number; getMonth(): number; getYear(): number };
      };
    };
  };
  export default lunarJavascript;
}
