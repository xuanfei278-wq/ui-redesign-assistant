/**
 * 已废弃滑动流程。
 * 现行规则：点开大图后立刻 fetch，不要滚动灯箱。
 * 见 `.cursor/rules/ui-redesign-learning.mdc`
 */
const FETCH_ONCE_EXPRESSION = `new Promise(async (resolve) => {
  const img = document.querySelector('.VFtkdxbR img')
    || document.querySelector('img.transparent-img-black-bg')
    || document.querySelector('img[src*="hbimg"]');
  if (!img) { resolve({ ok:false, reason:'no-img' }); return; }
  const resp = await fetch(img.currentSrc || img.src);
  const buf = await resp.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  resolve({
    ok: true,
    pin: (location.pathname.match(/pins\\/(\\d+)/) || [])[1],
    w: img.naturalWidth,
    h: img.naturalHeight,
    ratio: +(img.naturalHeight / img.naturalWidth).toFixed(2),
    size: bytes.length,
    type: resp.headers.get('content-type') || 'image/png',
    b64: btoa(binary),
  });
})`;

// 兼容旧名：不再导出滚动表达式
const SCROLL_ONCE_EXPRESSION = null;

module.exports = { FETCH_ONCE_EXPRESSION, SCROLL_ONCE_EXPRESSION };
