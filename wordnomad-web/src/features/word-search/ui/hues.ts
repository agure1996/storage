/** One colour per hidden word, so found words stay apart in the grid and the list shows which is which. */
export const HUES = ['#f2b35e', '#8fb6f5', '#8ee0ae', '#f39a90', '#c9a7f5', '#7fd6d0', '#f5d36b', '#9fb9f0', '#f0a3c8', '#b7d98a'];

export const hueFor = (index: number) => HUES[index % HUES.length] as string;
