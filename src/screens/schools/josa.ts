/** 받침이 있으면 '을', 없으면 '를'(한글 아닌 끝 글자는 '를') */
export function eulReul(word: string) {
  const c = word.trim().charCodeAt(word.trim().length - 1);
  if (c < 0xac00 || c > 0xd7a3) return '를';
  return (c - 0xac00) % 28 ? '을' : '를';
}
