const letters: Record<string, string> = {
  a:'а', b:'б', d:'д', e:'е', f:'ф', g:'г', h:'ҳ', i:'и', j:'ж', k:'к', l:'л',
  m:'м', n:'н', o:'о', p:'п', q:'қ', r:'р', s:'с', t:'т', u:'у', v:'в', x:'х',
  y:'й', z:'з', sh:'ш', ch:'ч', 'o’':'ў', 'g’':'ғ', ya:'я', yo:'ё', yu:'ю', ye:'е', '’':'ъ',
}

export function cyrillic(text: string) {
  return text.replace(/https?:\/\/\S+|www\.\S+|[\w.+-]+@[\w.-]+|[@#]\w+|[a-z]+(?:['‘’ʻʼ][a-z]*)*/gi, (word) => {
    if (/[.@#:/]/.test(word)) return word
    return word.replace(/[og]['‘’ʻʼ]|sh|ch|y[aeu]|yo(?!['‘’ʻʼ])|./gi, (token, index) => {
      const key = token.toLowerCase().replace(/['‘ʻʼ]/g, '’')
      const result = key === 'e' && (!index || /[aioue]/i.test(word[index - 1])) ? 'э' : letters[key] ?? token
      return /[A-Z]/.test(token[0]) ? result.toUpperCase() : result
    })
  })
}

export function shorten(text: string) {
  const concise = text.replace(/\b(?:juda ham|albatta|haqiqatan ham|umuman olganda),?[ \t]+/gi, '')
  if (concise.trim() && concise !== text) return concise
  const first = text.match(/^[\s\S]*?[.!?](?=\s+\S)/)
  if (first) return first[0]
  const words = text.split(/\s+/)
  if (words.length < 3) return text
  return words.slice(0, Math.floor(words.length * 0.75)).join(' ') + '…'
}

export function changeTone(text: string) {
  const formal = /^Salom[!,]?\s+/i.test(text)
  const body = text.replace(/^(?:Salom|Assalomu alaykum)[!,.]?\s+/i, '')
  if (formal) {
    return 'Assalomu alaykum. ' + body
      .replace(/bizga yozing/gi, 'biz bilan bog‘laning')
      .replace(/bilib oling/gi, 'ma’lumot oling')
      .replace(/!$/, '.')
  }
  return 'Salom! ' + body
    .replace(/biz bilan bog[‘’ʻ']laning/gi, 'bizga yozing')
    .replace(/ma[‘’ʻ']lumot oling/gi, 'bilib oling')
    .replace(/\.$/, '!')
}
