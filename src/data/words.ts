import data from './words.json'

export type Word = {
  id: string
  vietnamese: string
  german: string
  category: string
  emoji: string
}

export const words: Word[] = data
