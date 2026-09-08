/** Collision-resistant, sortable id: base36 timestamp + random suffix. */
export function newId(prefix = ''): string {
  const time = Date.now().toString(36);
  let rand = '';
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    rand = Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('');
  } else {
    rand = Math.random().toString(36).slice(2, 12);
  }
  return prefix ? `${prefix}_${time}${rand}` : `${time}${rand}`;
}
