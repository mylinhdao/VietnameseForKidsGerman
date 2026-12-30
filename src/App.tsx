import { useState } from 'react'
import { words } from './data/words'

const MASTERED_KEY = 'wort-fuer-wort-mastered-v1'
const ALL_CATEGORIES = 'Alle Themen'
const categories = [ALL_CATEGORIES, ...new Set(words.map((word) => word.category))]

function readMasteredWords(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(MASTERED_KEY) ?? '[]')
    if (!Array.isArray(saved)) return []
    const knownIds = new Set(words.map((word) => word.id))
    return [...new Set(saved.filter((id): id is string => typeof id === 'string' && knownIds.has(id)))]
  } catch {
    return []
  }
}

function shuffle<T,>(items: T[]): T[] {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export default function App() {
  const [study, setStudy] = useState(() => {
    const masteredIds = readMasteredWords()
    const mastered = new Set(masteredIds)
    return {
      masteredIds,
      activeCategory: ALL_CATEGORIES,
      queue: shuffle(words.filter((word) => !mastered.has(word.id)).map((word) => word.id)),
    }
  })
  const [showAnswer, setShowAnswer] = useState(false)
  const activeWords = study.activeCategory === ALL_CATEGORIES
    ? words
    : words.filter((item) => item.category === study.activeCategory)
  const learnedInCategory = activeWords.filter((item) => study.masteredIds.includes(item.id)).length
  const word = words.find((item) => item.id === study.queue[0])

  function chooseCategory(category: string) {
    const mastered = new Set(study.masteredIds)
    const categoryWords = category === ALL_CATEGORIES
      ? words
      : words.filter((item) => item.category === category)
    setStudy({
      ...study,
      activeCategory: category,
      queue: shuffle(categoryWords.filter((item) => !mastered.has(item.id)).map((item) => item.id)),
    })
    setShowAnswer(false)
  }

  function resetLearningProgress() {
    try {
      localStorage.removeItem(MASTERED_KEY)
    } catch {
      // Der Stapel kann auch ohne Browser-Speicher zurückgesetzt werden.
    }
    setStudy({
      masteredIds: [],
      activeCategory: ALL_CATEGORIES,
      queue: shuffle(words.map((item) => item.id)),
    })
    setShowAnswer(false)
  }

  function nextCard(knewIt: boolean) {
    if (!word) return

    if (knewIt && !study.masteredIds.includes(word.id)) {
      const masteredIds = [...study.masteredIds, word.id]
      try {
        localStorage.setItem(MASTERED_KEY, JSON.stringify(masteredIds))
      } catch {
        // Die Karten funktionieren auch, wenn der Browser Speichern verhindert.
      }
      setStudy({
        ...study,
        masteredIds,
        queue: study.queue.filter((id) => id !== word.id),
      })
    } else if (knewIt) {
      setStudy({ ...study, queue: study.queue.filter((id) => id !== word.id) })
    } else {
      // Falsch beantwortete Wörter kommen ans Ende und werden später wiederholt.
      setStudy({ ...study, queue: [...study.queue.slice(1), word.id] })
    }
    setShowAnswer(false)
  }

  function speakWord() {
    if (!word) return
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(word.vietnamese)
    utterance.lang = 'vi-VN'
    window.speechSynthesis.speak(utterance)
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#start" aria-label="Wort für Wort Startseite">
          <span className="brand-mark" aria-hidden="true">W</span>
          <span>Wort für Wort</span>
        </a>
        <span className="language-pill"><span aria-hidden="true">🇻🇳</span> Vietnamesisch</span>
      </header>

      <section className="welcome" id="start">
        <div className="eyebrow"><span className="sparkle">✦</span> DEIN KLEINES LERNABENTEUER</div>
        <h1>Xin chào! <span className="wave" aria-hidden="true">👋</span></h1>
        <p>Schön, dass du da bist. Heute lernen wir ein paar neue Wörter!</p>
      </section>

      <section className="lesson" aria-labelledby="lesson-title">
        <div className="lesson-heading">
          <div>
            <div className="section-kicker">DEINE LERNEINHEIT</div>
            <h2 id="lesson-title">{study.activeCategory === ALL_CATEGORIES ? 'Erste Wörter' : study.activeCategory}</h2>
          </div>
          <div className="progress-summary">
            <div className="progress-label"><span className="progress-star">★</span> {learnedInCategory} / {activeWords.length} gelernt</div>
            <button
              className="reset-progress-button"
              type="button"
              onClick={resetLearningProgress}
              disabled={study.masteredIds.length === 0}
            >
              Lernstand zurücksetzen
            </button>
          </div>
        </div>

        <div className="category-picker" role="group" aria-label="Themengebiet auswählen">
          {categories.map((category) => {
            const count = category === ALL_CATEGORIES ? words.length : words.filter((item) => item.category === category).length
            return (
              <button
                className={`category-button${study.activeCategory === category ? ' selected' : ''}`}
                type="button"
                aria-pressed={study.activeCategory === category}
                onClick={() => chooseCategory(category)}
                key={category}
              >
                {category}<span>{count}</span>
              </button>
            )
          })}
        </div>

        <div className="progress-track" aria-label={`${learnedInCategory} von ${activeWords.length} Wörtern gelernt`}>
          <div className="progress-fill" style={{ width: `${(learnedInCategory / activeWords.length) * 100}%` }} />
        </div>

        {word ? (
          <>
            <article className="flashcard" aria-live="polite">
              <div className="card-topline">
                <span className="category-chip">{word.category}</span>
                <span className="card-count">{study.queue.length} <span>noch offen</span></span>
              </div>
              <div className="word-art" aria-hidden="true">{word.emoji}</div>
              <div className="word-label">WIE SAGT MAN AUF VIETNAMESISCH?</div>
              <div className="word-prompt">{showAnswer ? word.vietnamese : word.german}</div>
              {showAnswer && <div className="translation">{word.german} <span aria-hidden="true">·</span> Nordvietnamesisch</div>}
              <div className="card-actions">
                {showAnswer ? (
                  <button className="speak-button" onClick={speakWord} type="button" aria-label={`Aussprache von ${word.vietnamese} anhören`}>
                    <span aria-hidden="true">🔊</span> Anhören
                  </button>
                ) : (
                  <button className="reveal-button" onClick={() => setShowAnswer(true)} type="button">Karte umdrehen <span aria-hidden="true">↗</span></button>
                )}
              </div>
            </article>

            {showAnswer ? (
              <div className="rating-actions">
                <button className="rating-button retry" onClick={() => nextCard(false)} type="button"><span aria-hidden="true">↻</span> Noch üben</button>
                <button className="rating-button knew" onClick={() => nextCard(true)} type="button"><span aria-hidden="true">✓</span> Gewusst!</button>
              </div>
            ) : (
              <p className="hint"><span aria-hidden="true">💡</span> Versuch erst zu raten, bevor du die Karte umdrehst.</p>
            )}
          </>
        ) : (
          <article className="flashcard completion-card" aria-live="polite">
            <div className="word-art" aria-hidden="true">🎉</div>
            <div className="word-prompt">Alle Wörter gelernt!</div>
            <p>Du hast alle {activeWords.length} Wörter{study.activeCategory === ALL_CATEGORIES ? '' : ` aus „${study.activeCategory}”`} als gewusst markiert. Toll gemacht!</p>
            <button className="reveal-button" type="button" onClick={() => {
              const categoryIds = new Set(activeWords.map((item) => item.id))
              const masteredIds = study.masteredIds.filter((id) => !categoryIds.has(id))
              try { localStorage.removeItem(MASTERED_KEY) } catch { /* Speichern ist optional. */ }
              try { localStorage.setItem(MASTERED_KEY, JSON.stringify(masteredIds)) } catch { /* Speichern ist optional. */ }
              setStudy({
                ...study,
                masteredIds,
                queue: shuffle(activeWords.map((item) => item.id)),
              })
            }}>Noch einmal spielen <span aria-hidden="true">↻</span></button>
          </article>
        )}
      </section>

      <footer>In kleinen Schritten lernst du Großes. <span aria-hidden="true">🌱</span></footer>
    </main>
  )
}
