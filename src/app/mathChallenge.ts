/** A question in words that a parent can answer and a small child cannot: "Was ist dreihundertzwölf minus dreiundzwanzig?". */
const ONES = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn']
const TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig']

/** A German number in words, 0 to 999999 ("dreihundertzwölf", "sechshundertdreiundvierzig"). */
export function numberWords(n: number): string {
  if (n < 0 || n > 999999 || !Number.isInteger(n)) throw new RangeError(`no words for ${n}`)
  if (n === 0) return 'null'
  if (n >= 1000) {
    const k = Math.floor(n / 1000)
    const rest = n % 1000
    return (k === 1 ? 'eintausend' : `${below1000(k)}tausend`) + (rest ? below1000(rest, true) : '')
  }
  return below1000(n, true)
}

/** `last`: a trailing one is "eins", inside a number it is "ein". */
function below1000(n: number, last = false): string {
  const h = Math.floor(n / 100)
  const r = n % 100
  let out = h ? `${ONES[h]}hundert` : ''
  if (r === 0) return out
  if (r === 1) out += last ? 'eins' : 'ein'
  else if (r < 20) out += ONES[r]
  else {
    const o = r % 10
    out += (o ? `${ONES[o]}und` : '') + TENS[Math.floor(r / 10)]
  }
  return out
}

export interface Challenge { text: string; answer: number }
const between = (lo: number, hi: number, rng: () => number): number => lo + Math.floor(rng() * (hi - lo + 1))

/** Either a three-digit number minus a two-digit one, or a two-digit number times a three-digit one. Always in words. */
export function makeChallenge(rng: () => number): Challenge {
  if (rng() < 0.5) {
    const a = between(301, 999, rng)
    const b = between(11, 99, rng)
    return { text: `Was ergibt ${numberWords(a)} minus ${numberWords(b)}?`, answer: a - b }
  }
  const a = between(11, 29, rng)
  const b = between(101, 899, rng)
  return { text: `Was ergibt ${numberWords(a)} mal ${numberWords(b)}?`, answer: a * b }
}
