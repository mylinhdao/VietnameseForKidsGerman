import { useState } from 'react'
import { learningSequence, words, type Word } from './data/words'
import { sentences } from './data/sentences'
import { newWordsForSession } from './data/sessionPlanning'

const PROGRESS_KEY = 'wort-fuer-wort-session-progress-v3'
const PREVIOUS_PROGRESS_KEY = 'wort-fuer-wort-spaced-progress-v2'
const LEGACY_MASTERED_KEY = 'wort-fuer-wort-mastered-v1'
const DIRECTION_KEY = 'wort-fuer-wort-direction-v1'
const SENTENCE_PROGRESS_KEY = 'wort-fuer-wort-sentence-progress-v1'
type DirectionMode = 'german-to-vietnamese' | 'vietnamese-to-german' | 'random'
type WordProgress = { stage: number; dueRound: number | null }
type ProgressMap = Record<string, WordProgress>
type StudyState = { progress: ProgressMap; round: number; queue: string[] }

function saveStudyState(study: StudyState) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(study))
    localStorage.removeItem(PREVIOUS_PROGRESS_KEY)
    localStorage.removeItem(LEGACY_MASTERED_KEY)
  } catch {
    // Die App funktioniert auch, wenn der Browser das Speichern verhindert.
  }
}

function makeSessionQueue(selectedWords: Word[], progress: ProgressMap, round: number) {
  const selectedIds = new Set(selectedWords.map((word) => word.id))
  const due = selectedWords.filter((word) => {
    const record = progress[word.id]
    return record && record.stage < 5 && record.dueRound !== null && record.dueRound <= round
  })
  const unseen = learningSequence.filter((word) => selectedIds.has(word.id) && !progress[word.id])
  const newWordLimit = newWordsForSession(due.length)
  const newWordIds = shuffle(unseen.slice(0, newWordLimit).map((word) => word.id))
  return shuffle([...due.map((word) => word.id), ...newWordIds])
}

function readStudyState(): StudyState {
  const knownIds = new Set(words.map((word) => word.id))
  let saved: unknown = null
  try {
    saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null')
  } catch {
    saved = null
  }

  if (saved && typeof saved === 'object' && !Array.isArray(saved) && 'progress' in saved) {
    const snapshot = saved as { progress?: unknown; round?: unknown; queue?: unknown }
    const round = typeof snapshot.round === 'number' && snapshot.round >= 1 ? Math.floor(snapshot.round) : 1
    const progress: ProgressMap = {}
    if (snapshot.progress && typeof snapshot.progress === 'object' && !Array.isArray(snapshot.progress)) {
      for (const [id, value] of Object.entries(snapshot.progress)) {
        if (!knownIds.has(id) || !value || typeof value !== 'object') continue
        const record = value as { stage?: unknown; dueRound?: unknown }
        if (typeof record.stage !== 'number' || record.stage < 1 || record.stage > 5) continue
        progress[id] = {
          stage: record.stage,
          dueRound: record.stage === 5 ? null : typeof record.dueRound === 'number' ? record.dueRound : round + 1,
        }
      }
    }
    const queue = Array.isArray(snapshot.queue)
      ? snapshot.queue.filter((id): id is string => typeof id === 'string' && knownIds.has(id))
      : makeSessionQueue(words, progress, round)
    return { progress, round, queue }
  }

  // Ältere Stände werden in die erste fällige Lernrunde übernommen, ohne echte Kalenderdaten weiterzuführen.
  const oldProgress: ProgressMap = {}
  const oldSource = saved && typeof saved === 'object' && !Array.isArray(saved)
    ? saved
    : (() => {
        try { return JSON.parse(localStorage.getItem(PREVIOUS_PROGRESS_KEY) ?? localStorage.getItem(LEGACY_MASTERED_KEY) ?? '[]') } catch { return [] }
      })()
  if (Array.isArray(oldSource)) {
    for (const id of oldSource) if (typeof id === 'string' && knownIds.has(id)) oldProgress[id] = { stage: 1, dueRound: 2 }
  } else if (oldSource && typeof oldSource === 'object') {
    for (const [id, value] of Object.entries(oldSource)) {
      if (!knownIds.has(id) || !value || typeof value !== 'object') continue
      const record = value as { stage?: unknown }
      if (typeof record.stage === 'number' && record.stage >= 1 && record.stage <= 5) {
        oldProgress[id] = { stage: record.stage, dueRound: record.stage === 5 ? null : 2 }
      }
    }
  }
  const initial: StudyState = { progress: oldProgress, round: 1, queue: makeSessionQueue(words, oldProgress, 1) }
  saveStudyState(initial)
  return initial
}

function readDirectionMode(): DirectionMode {
  try {
    const saved = localStorage.getItem(DIRECTION_KEY)
    if (saved === 'vietnamese-to-german' || saved === 'random') return saved
  } catch {
    // Die App funktioniert auch ohne gespeicherte Einstellungen.
  }
  return 'german-to-vietnamese'
}

function nextDirection(mode: DirectionMode): Exclude<DirectionMode, 'random'> {
  if (mode !== 'random') return mode
  return Math.random() < 0.5 ? 'german-to-vietnamese' : 'vietnamese-to-german'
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
  const [study, setStudy] = useState<StudyState>(readStudyState)
  const [directionMode, setDirectionMode] = useState<DirectionMode>(readDirectionMode)
  const [cardDirection, setCardDirection] = useState<Exclude<DirectionMode, 'random'>>(() => nextDirection(readDirectionMode()))
  const [showAnswer, setShowAnswer] = useState(false)
  const [sentenceMode, setSentenceMode] = useState(false)
  const [sentenceProgress, setSentenceProgress] = useState<ProgressMap>(() => {
    try { return JSON.parse(localStorage.getItem(SENTENCE_PROGRESS_KEY) ?? '{}') as ProgressMap } catch { return {} }
  })
  const [sentenceQueue, setSentenceQueue] = useState<string[]>([])
  const activeDirection = directionMode === 'random' ? cardDirection : directionMode
  const learnedCount = words.filter((item) => study.progress[item.id]?.stage === 5).length
  const unseenCount = words.filter((item) => !study.progress[item.id]).length
  const stageCounts = Array.from({ length: 6 }, (_, stage) => words.filter((item) => (study.progress[item.id]?.stage ?? 0) === stage).length)
  const nextDueRound = words
    .map((item) => study.progress[item.id])
    .filter((record): record is WordProgress => Boolean(record && record.stage < 5 && record.dueRound !== null))
    .reduce<number | null>((earliest, record) => earliest === null || (record.dueRound as number) < earliest ? record.dueRound : earliest, null)
  const word = words.find((item) => item.id === study.queue[0])
  const unlockedSentences = sentences.filter((sentence) => sentence.wordIds.every((id) => (study.progress[id]?.stage ?? 0) >= 3))
  const activeSentenceQueue = sentenceQueue.filter((id) => unlockedSentences.some((item) => item.id === id))
  const sentence = sentenceMode ? unlockedSentences.find((item) => item.id === activeSentenceQueue[0]) : undefined
  const vietnameseVisible = activeDirection === 'german-to-vietnamese' ? showAnswer : !showAnswer

  function chooseDirection(mode: DirectionMode) {
    setDirectionMode(mode)
    setCardDirection(nextDirection(mode))
    try {
      localStorage.setItem(DIRECTION_KEY, mode)
    } catch {
      // Die Auswahl gilt für diese Sitzung auch ohne Browser-Speicher.
    }
    setShowAnswer(false)
  }

  function resetLearningProgress() {
    const reset: StudyState = {
      progress: {},
      round: 1,
      queue: makeSessionQueue(words, {}, 1),
    }
    saveStudyState(reset)
    setStudy(reset)
    setSentenceProgress({})
    setSentenceQueue([])
    localStorage.removeItem(SENTENCE_PROGRESS_KEY)
    setCardDirection(nextDirection(directionMode))
    setShowAnswer(false)
  }

  function startNextNewBatch() {
    const nextRound = study.round + 1
    const round = unseenCount === 0 && nextDueRound !== null ? Math.max(nextRound, nextDueRound) : nextRound
    const nextStudy: StudyState = {
      ...study,
      round,
      queue: makeSessionQueue(words, study.progress, round),
    }
    saveStudyState(nextStudy)
    setStudy(nextStudy)
    setCardDirection(nextDirection(directionMode))
    setShowAnswer(false)
  }

  function nextCard(knewIt: boolean) {
    if (sentenceMode && sentence) {
      const progress = { ...sentenceProgress }
      if (knewIt) {
        const stage = Math.min((progress[sentence.id]?.stage ?? 0) + 1, 5)
        const intervals = [1, 3, 7, 14]
        progress[sentence.id] = { stage, dueRound: stage === 5 ? null : study.round + intervals[stage - 1] }
      } else delete progress[sentence.id]
      setSentenceProgress(progress)
      localStorage.setItem(SENTENCE_PROGRESS_KEY, JSON.stringify(progress))
      setSentenceQueue(knewIt ? activeSentenceQueue.filter((id) => id !== sentence.id) : [...activeSentenceQueue.slice(1), sentence.id])
      setCardDirection(nextDirection(directionMode))
      setShowAnswer(false)
      return
    }
    if (!word) return

    if (knewIt) {
      const currentStage = study.progress[word.id]?.stage ?? 0
      const nextStage = Math.min(currentStage + 1, 5)
      const intervals = [1, 3, 7, 14]
      const progress = {
        ...study.progress,
        [word.id]: {
          stage: nextStage,
          dueRound: nextStage === 5 ? null : study.round + intervals[nextStage - 1],
        },
      }
      const nextStudy = {
        ...study,
        progress,
        queue: study.queue.filter((id) => id !== word.id),
      }
      saveStudyState(nextStudy)
      setStudy(nextStudy)
    } else {
      const progress = { ...study.progress }
      delete progress[word.id]
      const nextSentenceProgress = { ...sentenceProgress }
      sentences.filter((item) => item.wordIds.includes(word.id)).forEach((item) => { delete nextSentenceProgress[item.id] })
      setSentenceProgress(nextSentenceProgress)
      localStorage.setItem(SENTENCE_PROGRESS_KEY, JSON.stringify(nextSentenceProgress))
      const nextStudy = { ...study, progress, queue: [...study.queue.slice(1), word.id] }
      saveStudyState(nextStudy)
      // Falsch beantwortete Wörter starten wieder bei Stufe 0 und kommen später in dieser Runde zurück.
      setStudy(nextStudy)
    }
    setCardDirection(nextDirection(directionMode))
    setShowAnswer(false)
  }

  function speakWord() {
    const vietnamese = sentenceMode ? sentence?.vietnamese : word?.vietnamese
    if (!vietnamese) return
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(vietnamese)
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
            <h2 id="lesson-title">Dein Lernstand</h2>
          </div>
          <div className="progress-summary">
            <div className="progress-label"><span className="progress-star">★</span> {learnedCount} / {words.length} sicher gelernt</div>
            <button
              className="reset-progress-button"
              type="button"
              onClick={resetLearningProgress}
              disabled={Object.keys(study.progress).length === 0}
            >
              Lernstand zurücksetzen
            </button>
          </div>
        </div>

        <div className="stage-summary" aria-label="Wörter nach Lernstand">
          {[
            ['Neu · 0× richtig', stageCounts[0]],
            ['1× richtig', stageCounts[1]],
            ['2× richtig', stageCounts[2]],
            ['3× richtig', stageCounts[3]],
            ['4× richtig', stageCounts[4]],
            ['Sicher gelernt', stageCounts[5]],
          ].map(([label, count]) => (
            <div className={`stage-stat${label === 'Sicher gelernt' ? ' secure' : ''}`} key={label}>
              <span className="stage-count">{count}</span>
              <span className="stage-name">{label}</span>
            </div>
          ))}
        </div>

        <div className="filter-group direction-filter-group">
          <div className="filter-label">Lernmodus</div>
          <div className="category-picker" role="group" aria-label="Lernmodus auswählen">
            <button className={`category-button${!sentenceMode ? ' selected' : ''}`} type="button" aria-pressed={!sentenceMode} onClick={() => { setSentenceMode(false); setShowAnswer(false) }}>Vokabeln</button>
            <button className={`category-button${sentenceMode ? ' selected' : ''}`} type="button" aria-pressed={sentenceMode} onClick={() => { setSentenceMode(true); setSentenceQueue(shuffle(unlockedSentences.map((item) => item.id))); setShowAnswer(false) }}>Sätze ({unlockedSentences.length} / {sentences.length} frei)</button>
          </div>
        </div>

        {!sentenceMode && <div className="filter-group direction-filter-group">
          <div className="filter-label">Abfragerichtung</div>
          <div className="category-picker" role="group" aria-label="Abfragerichtung auswählen">
            <button className={`category-button${directionMode === 'german-to-vietnamese' ? ' selected' : ''}`} type="button" aria-pressed={directionMode === 'german-to-vietnamese'} onClick={() => chooseDirection('german-to-vietnamese')}>Deutsch → Vietnamesisch</button>
            <button className={`category-button${directionMode === 'vietnamese-to-german' ? ' selected' : ''}`} type="button" aria-pressed={directionMode === 'vietnamese-to-german'} onClick={() => chooseDirection('vietnamese-to-german')}>Vietnamesisch → Deutsch</button>
            <button className={`category-button${directionMode === 'random' ? ' selected' : ''}`} type="button" aria-pressed={directionMode === 'random'} onClick={() => chooseDirection('random')}>Zufällig</button>
          </div>
        </div>}

        <div className="progress-track" aria-label={`${learnedCount} von ${words.length} Wörtern sicher gelernt`}>
          <div className="progress-fill" style={{ width: `${(learnedCount / words.length) * 100}%` }} />
        </div>

        {sentenceMode ? (sentence ? (
          <>
            <article className="flashcard" aria-live="polite">
              <div className="card-topline"><span className="card-count">{activeSentenceQueue.length} <span>noch offen</span></span></div>
              <div className="word-label">{activeDirection === 'german-to-vietnamese' ? 'WIE SAGT MAN DAS AUF VIETNAMESISCH?' : 'WAS BEDEUTET DIESER SATZ?'}</div>
              <div className="word-prompt">{showAnswer
                ? activeDirection === 'german-to-vietnamese' ? sentence.vietnamese : sentence.german
                : activeDirection === 'german-to-vietnamese' ? sentence.german : sentence.vietnamese}</div>
              {showAnswer && <div className="translation">{activeDirection === 'german-to-vietnamese' ? sentence.german : sentence.vietnamese} <span aria-hidden="true">·</span> {activeDirection === 'german-to-vietnamese' ? 'Deutsch' : 'Nordvietnamesisch'}</div>}
              <div className="card-actions">
                {(activeDirection === 'german-to-vietnamese' ? showAnswer : !showAnswer) && <button className="speak-button" onClick={speakWord} type="button"><span aria-hidden="true">🔊</span> Anhören</button>}
                {!showAnswer && <button className="reveal-button" onClick={() => setShowAnswer(true)} type="button">Karte umdrehen <span aria-hidden="true">↗</span></button>}
              </div>
            </article>
            {showAnswer ? <div className="rating-actions"><button className="rating-button retry" onClick={() => nextCard(false)} type="button"><span aria-hidden="true">↻</span> Noch üben</button><button className="rating-button knew" onClick={() => nextCard(true)} type="button"><span aria-hidden="true">✓</span> Gewusst!</button></div> : <p className="hint"><span aria-hidden="true">💡</span> Versuch erst zu raten, bevor du die Karte umdrehst.</p>}
          </>
        ) : <article className="flashcard completion-card"><div className="word-prompt">{unlockedSentences.length ? 'Für heute fertig!' : 'Noch keine Sätze freigeschaltet'}</div><p>{unlockedSentences.length ? 'Alle Sätze dieser Runde sind geschafft.' : 'Ein Satz wird freigeschaltet, sobald alle darin vorkommenden Wörter mindestens 3× richtig waren.'}</p>{unlockedSentences.length > 0 && <button className="reveal-button" type="button" onClick={() => setSentenceQueue(shuffle(unlockedSentences.map((item) => item.id)))}>Sätze erneut üben <span aria-hidden="true">→</span></button>}</article>) : word ? (
          <>
            <article className="flashcard" aria-live="polite">
              <div className="card-topline">
                <span className="card-count">{study.queue.length} <span>noch offen</span></span>
              </div>
              <div className="word-label">{activeDirection === 'german-to-vietnamese' ? 'WIE SAGT MAN AUF VIETNAMESISCH?' : 'WAS HEISST DAS AUF DEUTSCH?'}</div>
              <div className="word-prompt">{showAnswer
                ? activeDirection === 'german-to-vietnamese' ? word.vietnamese : word.german
                : activeDirection === 'german-to-vietnamese' ? word.german : word.vietnamese}</div>
              {showAnswer && <div className="translation">{activeDirection === 'german-to-vietnamese' ? word.german : word.vietnamese} <span aria-hidden="true">·</span> {activeDirection === 'german-to-vietnamese' ? 'Deutsch' : 'Nordvietnamesisch'}</div>}
              <div className="card-actions">
                {vietnameseVisible && (
                  <button className="speak-button" onClick={speakWord} type="button" aria-label={`Aussprache von ${word.vietnamese} anhören`}>
                    <span aria-hidden="true">🔊</span> Anhören
                  </button>
                )}
                {!showAnswer && (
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
            <div className="word-prompt">{learnedCount === words.length ? 'Alle Wörter sicher gelernt!' : 'Für heute fertig!'}</div>
            <p>{learnedCount === words.length
              ? `Du hast alle ${words.length} Wörter über mehrere Wiederholungen sicher gelernt. Toll gemacht!`
              : unseenCount > 0
                ? `Es warten noch ${unseenCount} neue Wörter. In der nächsten Lernrunde kommen bis zu fünf dazu, zusammen mit fälligen Wiederholungen.`
                : nextDueRound !== null
                  ? `Die nächste Wiederholung ist in ${Math.max(1, nextDueRound - study.round)} Lernrunde(n) fällig.`
                  : 'Alle Lernrunden sind abgeschlossen.'}</p>
            {(unseenCount > 0 || (learnedCount < words.length && nextDueRound !== null)) && (
              <button className="reveal-button" type="button" onClick={startNextNewBatch}>
                {unseenCount > 0 ? 'Nächste Lernrunde starten' : 'Nächste Wiederholung starten'} <span aria-hidden="true">→</span>
              </button>
            )}
          </article>
        )}
      </section>

      <footer>In kleinen Schritten lernst du Großes. <span aria-hidden="true">🌱</span></footer>
    </main>
  )
}
