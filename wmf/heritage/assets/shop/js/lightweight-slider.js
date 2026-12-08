
    const lightweightSlideshow = function (el) {
        const slideshow = {
            init: function (el) {
                this.elem = el;
                this.inner = el.querySelector('.lightweight-slider-inner');
                this.slides = this.inner.querySelectorAll(':scope > .lightweight-slide');
                this.progressBarInner = null;
                this.pages = 1;
                this.perPage = 1;
                this.activePage = 1;
                this.activePageAtDragStart = 1;
                this.activePageEvent = null;
                this.origActivePage = 1;
                this.debounceTime = 250;
                this.isProgrammaticScroll = false;
                this.hasButtons = false;
                this.canShowControls = false;
                this.mouseDown = false;
                this.startX = 0;
                this.startY = 0;
                this.scrollLeft = 0;
                this.dragThreshold = 10;
                this.isDragged = false;
                this.isDraggedVertically = false;
                this.settings = {
                    showArrows: el.dataset.showArrows && el.dataset.showArrows === 'true' && !el.closest('[data-force-hide-arrows="true"]'),
                    forceArrowsCenter: el.dataset.forceArrowsCenter && el.dataset.forceArrowsCenter === 'true',
                    showDots: el.dataset.showDots && el.dataset.showDots === 'true',
                    showProgressBar: el.dataset.showProgressBar && el.dataset.showProgressBar === 'true',
                    isDraggable: (el.dataset.isDraggable && el.dataset.isDraggable === 'true') || el.closest('.lightweight-slider-config')?.dataset.forceIsDraggable,
                    progressBarOutside: el.dataset.progressBarOutside && el.dataset.progressBarOutside === 'true',
                    progressBarClasses: el.dataset.progressBarClasses,
                    progressBarClassesInner: el.dataset.progressBarClassesInner || 'bg-black',
                    showControlsBreakpoint: el.dataset.showControlsBp || '(min-width: 1200px)',
                    pauseAllVidsBreakpoint: el.dataset.pauseAllVidsBp || '(min-width: 768px)',
                    pageSize: el.dataset.pageSize || null,
                }
                this.setCssVars();
                this.initControlsBreakpoint();
                this.createButtons();
                this.calculatePages();
                this.createOrReplaceDots();
                this.createOrReplaceProgressBar();
                this.removeVideosNotForViewport();
                this.addVideoListeners();
                this.addDragListeners();

                !navigator.maxTouchPoints && el.classList.add('no-touch');

                const recalculateOnResize = this.onResize.bind(this),
                    setCurPageOnScroll = this.onScroll.bind(this),
                    scrollEnd = this.onScrollEnd.bind(this);

                window.addEventListener('resize', this.debounce(recalculateOnResize, this.debounceTime));
                this.inner.addEventListener('scroll', setCurPageOnScroll);
                this.inner.addEventListener('scrollend', scrollEnd);

                this.inner.addEventListener('lwsRebuild', (ev) => {
                    this.lwsRebuild(ev);
                });

                this.inner.addEventListener('touchend', () => {
                    this.calculateCurrentPage();
                });
            },
            calculatePages: function () {
                const computedStyle = window.getComputedStyle(this.inner);
                this.perPage = Math.floor((this.inner.getBoundingClientRect().width - parseInt(computedStyle.paddingLeft) - parseInt(computedStyle.paddingRight)) / this.slides[0].getBoundingClientRect().width);
                let page = 1;
                [...this.slides].forEach((slide, i) => {
                    page = this.perPage > 1 ? Math.ceil(++i / this.perPage).toString() : ++i;
                    slide.dataset.page = page;
                });
                this.pages = parseInt(page);
                this.setButtonState();
            },
            createButtons: function () {
                if (this.settings.showArrows) {
                    this.buttonPrev = document.querySelector('#lws-controls .ls-prev').cloneNode(true);
                    this.buttonNext = document.querySelector('#lws-controls .ls-next').cloneNode(true);
                    this.elem.prepend(this.buttonPrev);
                    this.elem.append(this.buttonNext);
                    this.buttonPrev.addEventListener('click', () => this.scrollSlideshow(true));
                    this.buttonNext.addEventListener('click', () => this.scrollSlideshow());
                    this.hasButtons = true;
                }
                this.inner.querySelectorAll('.video').forEach((container) => {
                    container.prepend(document.querySelector('#lws-controls .video-icon').cloneNode(true));
                })
            },
            createOrReplaceDots: function () {
                if (this.settings.showDots) {
                    let newDots = document.querySelector('#lws-controls .dots').cloneNode(true),
                        oldDots = this.elem.querySelector('.dots');
                    if (this.pages > 1) {
                        for (let i = 1; i <= this.pages; i++) {
                            let dot = document.querySelector('#lws-controls .dot').cloneNode(true);
                            dot.addEventListener('click', () => this.scrollSlideshow(false, i));
                            dot.dataset.page = i.toString();
                            newDots.append(dot);
                        }
                    }
                    oldDots ? oldDots.replaceWith(newDots) : this.elem.append(newDots);
                    this.setDotsState();
                }
            },
            createOrReplaceProgressBar: function () {
                if (this.settings.showProgressBar && this.pages > 1) {
                    const progressBar = document.querySelector('#lws-controls .progress-bar').cloneNode(true),
                        classes = this.settings.progressBarClasses?.split(' '),
                        innerClasses = this.settings.progressBarClassesInner?.split(' '),
                        refEl = this.settings.progressBarOutside ? this.elem.parentElement : this.elem,
                        oldBar = refEl.querySelector('.progress-bar');
                    this.progressBarInner = progressBar.querySelector('.progress-bar-inner');
                    this.progressBarInner.style.width = (100 / this.pages) + '%';
                    classes && classes.forEach((c) => {
                        progressBar.classList.add(c);
                    });
                    innerClasses && innerClasses.forEach((c) => {
                        this.progressBarInner.classList.add(c);
                    })
                    oldBar ? oldBar.replaceWith(progressBar) : refEl.append(progressBar);
                }
            },
            scrollSlideshow: function (back, page, forceNextIfPossible, forceSmoothScroll) {
                let prev = !!back,
                    targetPage = page || false,
                    button = prev ? this.buttonPrev : this.buttonNext;
                if (this.pages > targetPage && !prev && !!forceNextIfPossible) {
                    targetPage++;
                }
                if (targetPage || !!forceSmoothScroll || (!button.classList.contains('disabled') && (prev ? this.activePage > 1 : this.activePage < this.pages))) {
                    !targetPage && button.classList.add('disabled');
                    let gap = parseInt(getComputedStyle(this.inner).gap),
                        offsetPerPage = (this.slides[0].clientWidth + (!isNaN(gap) ? gap : 0)) * this.perPage,
                        target = targetPage ? (targetPage - 1) : (prev ? (this.activePage - 2) : this.activePage);
                    this.isProgrammaticScroll = true;
                    this.inner.scrollTo({left: offsetPerPage * target, behavior: 'smooth'});
                    targetPage ? this.activePage = targetPage : (prev ? this.activePage-- : this.activePage++);
                    this.inner.dispatchEvent(new CustomEvent('lwsScrollStart', {'detail': {activePage: this.activePage}}));
                    this.setButtonState();
                    this.setDotsState();
                }
            },
            setButtonState: function () {
                if (this.hasButtons) {
                    this.pages > 1 ? this.elem.classList.add('hover-show') : this.elem.classList.remove('hover-show');
                    (this.pages > 1 && this.canShowControls) ? this.buttonPrev.classList.remove('hidden', 'hide') : this.buttonPrev.classList.add('hidden', 'hide');
                    (this.pages > 1 && this.canShowControls) ? this.buttonNext.classList.remove('hidden', 'hide') : this.buttonNext.classList.add('hidden', 'hide');
                    this.activePage > 1 ? this.buttonPrev.classList.remove('disabled') : this.buttonPrev.classList.add('disabled');
                    (this.activePage < this.pages) ? this.buttonNext.classList.remove('disabled') : this.buttonNext.classList.add('disabled');
                    this.inner.dispatchEvent(new CustomEvent('lwsButtonsActive', {detail: {prev: this.activePage > 1, next: this.activePage < this.pages}}))
                }
            },
            setDotsState: function () {
                let dots = this.elem.querySelector('.dots')
                if (dots) {
                    this.canShowControls ? dots.classList.remove('hidden') : dots.classList.add('hidden');
                    dots.querySelectorAll('.dot').forEach((el) => {
                        if (el.matches('[data-page="' + this.activePage.toString() + '"]')) {
                            el.classList.add('bg-tertiary-dark', 'pointer-events-none')
                        } else {
                            el.classList.remove('bg-tertiary-dark', 'pointer-events-none')
                        }
                    });
                }
            },
            lwsRebuild: function (event) {
                this.setActivePage(event.detail?.newActivePage);
                this.setButtonState();
                this.setDotsState();
            },
            onResize: function () {
                this.calculatePages();
                this.calculateCurrentPage();
                this.createOrReplaceDots();
                this.createOrReplaceProgressBar();
                this.onScroll();
                this.setCssVars();
            },
            onScroll: function () {
                if (this.settings.showProgressBar && this.progressBarInner && !this.isProgrammaticScroll) {
                    this.calculateCurrentPage();
                    this.progressBarInner.style.transform = 'translateX(' + (this.activePage - 1) * 100 + '%)';
                }
            },
            onScrollEnd: function () {
                this.isProgrammaticScroll = false;
                this.onScroll();
                this.inner.dispatchEvent(new CustomEvent('lwsScrollEnd', {'detail': {activePage: this.activePageEvent || this.activePage}}));
                this.activePageEvent = null;
            },
            calculateCurrentPage: function () {
                if(this.inner.scrollLeft + this.inner.clientWidth >= this.inner.scrollWidth) {
                    this.activePage = parseInt(this.pages);
                    this.setButtonState();
                } else {
                    for (const slide of [...this.slides]) {
                        if (slide.getBoundingClientRect().x >= this.inner.getBoundingClientRect().x) {
                            this.activePage = parseInt(slide.dataset.page);
                            this.setButtonState();
                            break;
                        }
                    }
                }
            },
            setActivePage(page) {
                page && (this.activePage = page) && this.setButtonState();
            },
            debounce: function (func, delay) {
                let timer;
                return (...args) => {
                    clearTimeout(timer)
                    timer = setTimeout(() => {
                        func.apply(this, args)
                    }, delay);
                }
            },
            addVideoListeners: function () {
                this.inner.querySelectorAll('video').forEach((vid) => {
                    vid.currentTime = 0.001;
                    let muted = vid.muted;
                    if (!muted) {
                        vid.muted = true;
                    }
                    let playPromise = vid.play();
                    if (playPromise !== undefined && !vid.autoplay) {
                        playPromise.then(_ => {
                            vid.pause();
                            vid.muted = false;
                        });
                    } else if (!muted) {
                        vid.muted = false;
                    }
                    vid.addEventListener('click', () => {
                        if (!vid.dataset.lastClick || parseInt(vid.dataset.lastClick) + 1000 < Date.now()) {
                            vid.play();
                        }
                        delete vid.dataset.lastClick;
                    });
                    vid.addEventListener('play', () => {
                        vid.controls = true;
                        vid.classList.add('playing');
                    });
                    vid.addEventListener('pause', () => {
                        vid.controls = false;
                        vid.classList.remove('playing');
                        vid.dataset.lastClick = Date.now();
                    });
                });
            },
            removeVideosNotForViewport: function () {
                this.inner.querySelectorAll('video').forEach((vid) => {
                    window.getComputedStyle(vid, null).display === 'none' && vid.remove();
                    window.getComputedStyle(vid, null).display !== 'none' && vid.classList.remove('pagebuilder-mobile-hidden', 'pagebuilder-mobile-only');
                })
            },
            addDragListeners: function () {
                ['touchstart', 'touchmove', 'touchend'].forEach((eventName) => {
                    this.inner.addEventListener(eventName, (ev) => {
                        if (ev.touches?.length === 1) {
                            if (ev.type === 'touchstart') {
                                this.setPointerDownData(ev.touches[0].screenX, ev.touches[0].screenY);
                            } else if (ev.type === 'touchmove') {
                                this.handleDrag(ev, ev.touches[0].screenX, ev.touches[0].screenY);
                            }
                        } else if (ev.type === 'touchend') {
                            this.handlePointerUp(ev, ev.changedTouches[0].screenX);
                        }
                    })
                })
                if (this.settings.isDraggable) {
                    this.inner.addEventListener('mousedown', (ev) => {
                        this.mouseDown = true;
                        this.setPointerDownData(ev.pageX);
                    });
                    ['mouseleave', 'mouseup'].forEach((eventName) => {
                        this.inner.addEventListener(eventName, (ev) => {
                            if (this.mouseDown) {
                                this.handlePointerUp(ev, ev.pageX);
                                this.mouseDown = false;
                            }
                        });
                    });
                    ['mousemove', 'dragstart'].forEach((eventName) => {
                        this.inner.addEventListener(eventName, (ev) => {
                            if (!this.mouseDown) return;
                            this.handleDrag(ev, ev.pageX);
                        })
                    })
                }
            },
            setPointerDownData: function (startX, startY) {
                const x = startX || 0;
                this.startX = x;
                this.startY = startY || 0;
                this.scrollLeft = this.inner.scrollLeft;
                this.activePageAtDragStart = parseInt(this.activePage);
                this.inner.classList.add('!overflow-hidden');
            },
            handleDrag: function (event, posX, posY) {
                const diffX = this.startX > posX ? this.startX - posX : posX - this.startX,
                    diffY = this.startY > posY ? this.startY - posY : posY - this.startY,
                    isMouse = event.type === 'mousemove' || event.type === 'dragstart';
                isMouse && event.preventDefault();
                this.isDragged = diffX > this.dragThreshold;
                this.isDraggedVertically = diffY > diffX;
                if (this.isDragged && !this.isDraggedVertically) {
                    event.preventDefault();
                    const x = posX - this.inner.offsetLeft;
                    this.inner.scrollLeft = (this.scrollLeft + this.startX - x);
                    this.inner.classList.add('pointer-events-none');
                    this.inner.classList.remove('!overflow-hidden');
                    this.inner.classList.add('!snap-none');
                    this.slides.forEach((el) => {
                        el.classList.add('pointer-events-none');
                    })
                }
            },
            handlePointerUp: function (ev, x) {
                if (this.isDragged) {
                    const back = x > this.startX,
                        newPage = back ? (this.activePageAtDragStart > 1 ? this.activePageAtDragStart - 1 : 1) : this.activePageAtDragStart + 1,
                        target = this.inner.querySelector('[data-page="' + newPage + '"]');
                    if (target && newPage > 0) {
                        const innerScrollPadding = parseInt(window.getComputedStyle(this.inner).scrollPaddingLeft || 0);
                        this.activePageEvent = newPage <= this.pages ? newPage : null;
                        this.isProgrammaticScroll = true;
                        this.inner.scrollTo({top: 0, left: (newPage === 1 ? 0 : target.offsetLeft - innerScrollPadding), behavior: 'smooth'});
                        this.activePage = newPage;
                        this.setButtonState();
                    }
                }
                this.inner.classList.remove('!snap-none');
                setTimeout(() => {
                    this.inner.classList.remove('pointer-events-none');
                    this.inner.classList.remove('!overflow-hidden');
                    this.slides.forEach((el) => {
                        el.classList.remove('pointer-events-none');
                    });
                }, 300);
                this.isDragged = false;
                this.isDraggedVertically = false;
            },
            initControlsBreakpoint: function () {
                const controlsBp = window.matchMedia(this.settings.showControlsBreakpoint);
                this.canShowControls = controlsBp.matches;
                controlsBp.addEventListener('change', (ev) => {
                    this.canShowControls = ev.matches;
                });
            },
            setCssVars: function () {
                this.elem.style.setProperty('--lws-side', ((document.body.clientWidth - this.elem.clientWidth) / 2).toString() + 'px');
                let img = this.inner.querySelector('.image, .video, .product-card-inner');
                if (img) {
                    !this.settings.forceArrowsCenter && this.elem.style.setProperty('--lws-imgHeight', img.clientHeight.toString() + 'px');
                    !img.clientHeight && this.addCollapseOpenedListener();
                }
            },
            addCollapseOpenedListener() {
                this.elem.addEventListener('collapse-opened', () => {
                    this.onResize();
                })
            }
        }
        const LightweightSlideshow = Object.create(slideshow);
        LightweightSlideshow.init(el);
    };
    (function () {
        document.querySelectorAll('.lightweight-slider').forEach((el) => {
            lightweightSlideshow(el);
        });
        document.querySelectorAll('.add-lws-listener').forEach((el) => {
            const observer = new MutationObserver((ev) => {
                for (const mutation of ev) {
                    if (mutation.type === 'childList' && mutation.addedNodes.length) {
                        for (const node of mutation.addedNodes) {
                            node.nodeType === 1 && node.querySelectorAll('.lightweight-slider').forEach((el) => {
                                lightweightSlideshow(el);
                            })
                        }
                    }
                }
            });
            observer.observe(el, {childList: true});
        });
    })();
