/* Public project navigation. Carry only a public page, its section and market filters. */
(() => {
  const sites = new Map([
    ['https://afn.forus.coop', { name: 'AFN', paths: /^\/(?:platform\/?|markets)?$/ }],
    ['https://icba.forus.coop', { name: 'ICBA', paths: /^\/(?:explore|apps\/[a-z0-9_]+)?$/ }],
    ['https://ips.forus.digital', { name: 'Instant payments', paths: /^\/(?:index\.html|research\.html)?$/ }],
  ]);
  const param = 'projectStart';

  function publicPage(value) {
    if (!value || value.length > 1000) return null;
    let url;
    try { url = new URL(value); } catch { return null; }
    const site = sites.get(url.origin);
    if (!site || url.username || url.password || !site.paths.test(url.pathname)) return null;
    const page = new URL(url.pathname, url.origin);
    if (url.pathname === '/markets') {
      const market = url.searchParams.get('market') || '';
      const service = url.searchParams.get('service') || '';
      if (!/^[A-Z]{2}$/.test(market) || !/^[a-z][a-z0-9-]{0,48}$/.test(service)) return null;
      page.searchParams.set('market', market);
      page.searchParams.set('service', service);
    }
    if (/^#[a-z][a-z0-9_-]{0,80}$/i.test(url.hash)) page.hash = url.hash;
    return page;
  }

  class ProjectNavigation extends HTMLElement {
    connectedCallback() {
      // Both static HTML and the ICBA React renderer supply the same native links.
      queueMicrotask(() => {
        if (!this.isConnected || this.controller) return;
        const back = this.querySelector('[data-project-back]');
        if (!back) return;
        this.controller = new AbortController();
        const options = { capture: true, signal: this.controller.signal };
        const incoming = publicPage(new URL(location.href).searchParams.get(param));
        const updateLink = (link) => {
          if (!link || link === back || link.hasAttribute('download')) return;
          const raw = link.getAttribute('href');
          if (!raw || raw.startsWith('#')) return;
          const target = new URL(link.href);
          if (!publicPage(target.href)) return;
          const crossSite = target.origin !== location.origin;
          const start = incoming || (crossSite && publicPage(location.href));
          if (!start) return;
          target.searchParams.set(param, start.href);
          link.href = target.href;
        };
        const refresh = () => {
          const here = publicPage(location.href);
          // Recompute the starting section when an in-page link changes the hash.
          this.querySelectorAll('a').forEach(updateLink);
          back.hidden = !incoming || incoming.href === here?.href;
          if (!back.hidden) {
            back.href = incoming.href;
            back.textContent = '← Back to ' + sites.get(incoming.origin).name;
          }
        };
        refresh();
        for (const event of ['hashchange', 'pageshow']) window.addEventListener(event, refresh, options);
        for (const event of ['focusin','pointerdown','contextmenu','click','auxclick']) {
          document.addEventListener(event, e => updateLink(e.target.closest?.('a[href]')), options);
        }
        const marketForm = document.querySelector('form[action^="/markets"]');
        if (incoming && marketForm) {
          marketForm.addEventListener('formdata', e => e.formData.set(param, incoming.href), options);
        }
      });
    }
    disconnectedCallback() {
      this.controller?.abort();
      this.controller = null;
    }
  }
  customElements.define('forus-project-navigation', ProjectNavigation);
})();
