
    document.querySelectorAll('.lightweight-collapse').forEach((el) => {
        let configEl = el.closest('[data-first-tab-open]');
        el.classList.add('initialized');
        if(!configEl || configEl.dataset.firstTabOpen !== 'false') {
            const content = el.querySelector('.collapse-content');
            el.querySelector('.collapse-heading')?.classList.add('active');
            content?.classList.add('active');
            content && (content.style.maxHeight = 'initial');
        }
    });
    document.addEventListener('click', (ev) => {
        const headerEl = ev.target.closest('.collapse-heading'),
              group = headerEl?.closest('.lightweight-collapse'),
              openEl = headerEl?.closest('.collapse-container').querySelector('.collapse-content'),
              isActive = headerEl?.matches('.active');
        headerEl?.closest('.collapse-container').classList.toggle('is-target');
        if(headerEl && group && openEl) {
            group.querySelectorAll(':scope > .collapse-container > .active').forEach((el) => {
                if (!group.matches('.keep-open') || el.closest('.collapse-container.is-target')) {
                    el.classList.remove('active');
                    if (el.classList.contains('collapse-content')) {
                        let closeAnim = el.animate([
                            {maxHeight: el.scrollHeight + 'px'},
                            {maxHeight: 0}
                        ], 300);
                        closeAnim.onfinish = () => {
                            el.style.maxHeight = 0;
                            !isActive && window.scrollTo({top: headerEl.getBoundingClientRect().top + document.documentElement.scrollTop - (document.querySelector('header')?.scrollHeight || 0), behavior: 'smooth'});
                        }
                    }
                }
            });
            if(!isActive) {
                headerEl.classList.add('active');
                openEl.classList.add('active');
                let openAnim = openEl.animate([
                    {maxHeight: 0},
                    {maxHeight: openEl.scrollHeight + 'px'}
                ], 300);
                openAnim.onfinish = () => {
                    openEl.style.maxHeight = 'initial';
                }
                openEl.querySelectorAll('.lightweight-slider')?.forEach((el) => {
                    if (!el.dataset.collapseListenerFired) {
                        el.dispatchEvent(new CustomEvent('collapse-opened'));
                        el.dataset.collapseListenerFired = 'true';
                    }
                });
            }
        }
        headerEl?.closest('.collapse-container').classList.toggle('is-target');
    });
