/** Google Translate for a text, to check its meaning and hear a second voice. Language codes are its short ones (nl, en). */
export function googleTranslateUrl(text: string, from: string, to: string): string {
  const short = (code: string) => code.split('-')[0] ?? code;
  return `https://translate.google.com/?sl=${short(from)}&tl=${short(to)}&op=translate&text=${encodeURIComponent(text)}`;
}
