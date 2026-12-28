export function shouldScrollToTopAfterSwap(input: {
  readonly navigationType: string
  readonly hash: string
}): boolean {
  return input.navigationType !== 'traverse' && input.hash.length === 0
}
