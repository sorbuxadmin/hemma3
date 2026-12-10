'use strict';

{
  const url = new URL(location.href);
  const supplied = url.searchParams.get('demo');
  const valid = value => /^\d{13}\.[a-f0-9]{32}$/.test(value || '')
    && Number(value.split('.')[0]) > Date.now()
    && Number(value.split('.')[0]) <= Date.now() + 7 * 86400000;
  const parent = valid(supplied) ? sessionStorage.getItem('hemma-lab-return:' + supplied) : null;
  let token = valid(parent) ? parent : supplied;
  if (!valid(token)) {
    const random = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
    token = (Date.now() + 86400000) + '.' + random.slice(0, -1) + '0';
  }
  if (token !== supplied) {
    url.searchParams.set('demo', token);
    history.replaceState(null, '', url);
  }
}
