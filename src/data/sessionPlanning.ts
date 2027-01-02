export function newWordsForSession(dueReviewCount: number): number {
  if (dueReviewCount >= 20) return 0
  if (dueReviewCount >= 16) return 20 - dueReviewCount
  return 5
}
