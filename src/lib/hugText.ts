// Figma는 내용에 맞춘(Hug) 글자 상자 폭을 정수로 올림해요(예: 24.2px → 25px).
// 브라우저도 같게 하려고 .hug 글자의 실제 폭을 재서 min-width를 올림값으로 둬요.
// 칩·버튼·배지처럼 글자 폭으로 크기가 정해지는 부품이 Figma와 같은 폭·위치가 돼요.
let range: Range | null = null;
let scheduled = false;

function pass() {
  scheduled = false;
  range ??= document.createRange();
  document.querySelectorAll<HTMLElement>('.hug').forEach(el => {
    range!.selectNodeContents(el);
    const w = range!.getBoundingClientRect().width;
    const target = `${Math.ceil(w - 0.01)}px`;
    if (el.style.minWidth !== target) el.style.minWidth = target;
  });
}

export function schedule() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(pass);
}

export function startHugText() {
  const mo = new MutationObserver(schedule);
  mo.observe(document.body, { subtree: true, childList: true, characterData: true });
  document.fonts?.ready.then(schedule);
  // 글꼴(굵기별 woff2)이 늦게 오면 폭이 바뀌어요 → 받을 때마다 다시 재요
  document.fonts?.addEventListener?.('loadingdone', schedule);
  window.addEventListener('resize', schedule);
  schedule();
}
