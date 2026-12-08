    function wmfSubNavigation() {
        return {
            init() {
                // Wait for DOM to be ready
                this.$nextTick(() => {
                    const stickyElement = this.$el;

                    // Set up sticky navigation
                    const scrollElement = this.$el.parentElement.querySelector('.wmf-sub-navigation--scroll');
                    let scrollIsIntersected = false;

                    // move sticky element to main header
                    const headerElement = document.getElementById('header');
                    headerElement.append(stickyElement);

                    // Intersection Observer setup
                    const observer = new IntersectionObserver((entries) => {
                        entries.forEach(entry => {
                            if (entry.target.offsetTop < window.scrollY) {
                                if (!entry.isIntersecting) {
                                    stickyElement.classList.add('sticky');
                                    stickyElement.style.top = document.getElementById('header').offsetTop + 'px';
                                } else {
                                    stickyElement.classList.remove('sticky');
                                    stickyElement.style.top = '-100px';
                                }

                                scrollIsIntersected = true;
                            } else {
                                scrollIsIntersected = false;
                            }

                        });
                    }, { root: null, rootMargin: '0px', threshold: 1.0 });

                    observer.observe(scrollElement);

                    // Track scroll up
                    let lastScrollY = window.scrollY;
                    let isFirstScroll = true; // flag to skip first scroll

                    window.addEventListener('scroll', () => {
                        if (!scrollIsIntersected) {
                            return;
                        }
                        // Skip the first scroll event to prevent a jump with an anchor
                        if (isFirstScroll) {
                            isFirstScroll = false;
                            lastScrollY = window.scrollY; // sync position
                            setTimeout(() => isFirstScroll = true, 200); // reset first scroll detection
                            return;
                        }

                        const currentScrollY = window.scrollY;

                        if (currentScrollY < lastScrollY) {
                            stickyElement.classList.remove('sticky');
                            stickyElement.style.top = '-100px';
                        } else {
                            stickyElement.classList.add('sticky');
                            stickyElement.style.top = document.getElementById('header').offsetTop + 'px';
                        }

                        lastScrollY = currentScrollY;
                        isFirstScroll = true;
                    });


                    // Fix for if scrolled down and delay load of header elements
                    setTimeout(() => {
                        if (window.scrollY > 180) {
                            stickyElement.style.top = document.getElementById('header').offsetTop + 'px';
                        }
                    }, 300);
                });
            }
        };
    }

/* Prototype only: the shop starts this component through Alpine (x-data="wmfSubNavigation()"). */
document.querySelectorAll('.wmf-sub-navigation--header').forEach((el) => {
    const c = wmfSubNavigation();
    c.$el = el;
    c.$nextTick = (fn) => requestAnimationFrame(fn);
    c.init();
});
