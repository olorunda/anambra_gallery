// The public Experience Centre loads its animation + narration engine on demand,
// so admin pages that share this bundle stay light.
if (document.querySelector('[data-experience]')) {
    document.documentElement.classList.add('js-ready');
    import('./experience/index.js').catch((error) => {
        console.error('[experience] failed to start', error);
        document.documentElement.classList.remove('js-ready');
    });
}
