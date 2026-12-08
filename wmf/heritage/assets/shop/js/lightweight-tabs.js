
    (function() {
        document.querySelectorAll('.lightweight-tabs').forEach((el) => {
            el.querySelector('.tab-header')?.classList.add('active');
            el.querySelector('.tab')?.classList.add('active');
            el.classList.add('initialized');
        });

        document.addEventListener('click', (ev) => {
            const headerEl = ev.target.closest('.tab-header');
            if(headerEl?.dataset.idHeader && !headerEl.classList.contains('active')) {
                const tabContainer = headerEl.closest('.lightweight-tabs'),
                      newVisible = tabContainer?.querySelector('[data-id-tab="' + headerEl.dataset.idHeader + '"]');
                if(newVisible && tabContainer && !tabContainer.classList.contains('animating')) {
                    tabContainer.classList.add('animating');
                    tabContainer.querySelectorAll('.tab-header.active, .tab.active').forEach((sib) => {
                        sib.classList.remove('active');
                        if(sib.classList.contains('tab')) {
                            let closeAnim = sib.animate([
                                {maxHeight: sib.scrollHeight + 'px'},
                                {maxHeight: 0}
                            ], 500);
                            closeAnim.onfinish = () => {
                                sib.style.maxHeight = 0;
                            }
                        }
                    });
                    headerEl.classList.add('active');
                    newVisible.classList.add('active');
                    let openAnim = newVisible.animate([
                        {maxHeight: 0},
                        {maxHeight: newVisible.scrollHeight + 'px'}
                    ], 500);
                    openAnim.onfinish = () => {
                        newVisible.style.maxHeight = 'initial';
                        tabContainer.classList.remove('animating');
                    }
                }
            }
        })
    })();
