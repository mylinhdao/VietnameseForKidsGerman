import rawSentences from './sentences.json'
import { words } from './words'

export type Sentence = { id: string; vietnamese: string; german: string; wordIds: string[] }
const byTerm = new Map(words.map((word) => [word.vietnamese.trim().toLocaleLowerCase('vi'), word]))

export const sentences: Sentence[] = rawSentences.map((sentence) => {
  const wordIds = sentence.wordTerms.map((term) => {
    const word = byTerm.get(term.trim().toLocaleLowerCase('vi'))
    if (!word) throw new Error(`Satz ${sentence.id}: Vokabel „${term}“ fehlt in der Wortliste.`)
    return word.id
  })
  return { id: sentence.id, vietnamese: sentence.vietnamese, german: sentence.german, wordIds }
})
