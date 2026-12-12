export function nextReview(stage: number, understood: boolean, now = new Date()) {
  const days = [1, 3, 7, 14, 30]
  const date = new Date(now)
  date.setUTCDate(date.getUTCDate() + (understood ? days[Math.min(stage, 4)] : 1))
  return {
    reviewStage: understood ? Math.min(stage + 1, 5) : 0,
    due: date.toISOString().slice(0, 10),
  }
}
