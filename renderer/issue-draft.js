// Shared by the renderer and main process. Only the fixed issue composer can open.
(function () {
  function issueDraft(details, diagnostics, version) {
    const title = '[Bug] ' + Array.from(details.split(/\r?\n/)[0]).slice(0, 85).join('');
    const url = new URL('https://github.com/ricardofuly/poe2-currency-overlay/issues/new');
    url.searchParams.set('title', title);
    const body = [details, 'POE2 Currency Overlay ' + version,
      diagnostics && diagnostics.split('\n').map(line => '    ' + line).join('\n')
    ].filter(Boolean).join('\n\n');
    url.searchParams.set('body', body);
    // Long URLs can fail silently when handed off to the OS browser.
    const copy = url.href.length > 1900;
    if (copy) url.searchParams.delete('body');
    return { url: url.href, body, copy };
  }
  if (typeof module !== 'undefined') module.exports = issueDraft;
  else window.issueDraft = issueDraft;
})();
