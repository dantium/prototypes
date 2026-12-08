
    'use strict';

    (() => {
        const initVideos = (elements) => {
            elements.forEach(videoWrapperElement => {
                if (videoWrapperElement.parentElement.dataset.backgroundGradient === '1') {
                    videoWrapperElement.parentElement.dataset.backgroundGradient = '0';
                    videoWrapperElement.dataset.backgroundGradient = '0';
                } else {
                    videoWrapperElement.querySelector('div.overlay').style.background = 'transparent';
                }
                videoWrapperElement.querySelectorAll('video').forEach((videoElement) => {
                    let buttons = createButtons(videoElement.classList[0], videoWrapperElement.dataset.appearance);
                    let overlay = videoWrapperElement.querySelector('.overlay');
                    buttons.play.addEventListener('click', () => {
                        if (videoElement.paused) {
                            videoElement.play();
                            videoWrapperElement.classList.add('active')
                            buttons.play.classList.add('hide');
                            buttons.pause.classList.remove('hide');
                        }
                    });
                    buttons.pause.addEventListener('click', () => {
                        if (!videoElement.paused) {
                            videoElement.pause();
                            videoWrapperElement.classList.remove('active')
                            buttons.pause.classList.add('hide');
                            buttons.play.classList.remove('hide');
                        }
                    });
                    buttons.mute.addEventListener('click', () => {
                        if (!videoElement.muted) {
                            videoElement.muted = true;
                            buttons.mute.classList.add('hide');
                            buttons.unmute.classList.remove('hide');
                        }
                    });
                    buttons.unmute.addEventListener('click', () => {
                        if (videoElement.muted) {
                            videoElement.muted = false;
                            buttons.unmute.classList.add('hide');
                            buttons.mute.classList.remove('hide');
                        }
                    });
                    for (const [key, button] of Object.entries(buttons)) {
                        overlay.appendChild(button);
                    }
                    if (!videoElement.paused || videoElement.autoplay) {
                        videoWrapperElement.classList.add('active')
                        buttons.pause.classList.remove('hide');
                        buttons.play.classList.add('hide');
                    }
                    if (videoElement.muted) {
                        buttons.unmute.classList.remove('hide');
                        buttons.mute.classList.add('hide');
                    }

                    if (videoWrapperElement.dataset.hideMute === "1") {
                        buttons.unmute.classList.add('hide');
                        buttons.mute.classList.add('hide');
                    }

                    // WMFCR-1281: Causes a DOMException, see https://developer.chrome.com/blog/play-request-was-interrupted
                    // Additionally this would prevent autoplay from working
                    // // iOS init thumbnail fix
                    // videoElement.play();
                    // setTimeout(() => {
                    //     videoElement.pause();
                    // }, 0);
                    // iOS init thumbnail fix
                    if (!videoElement.autoplay) {
                        const playPromise = videoElement.play();
                        playPromise.then(_ => {
                            videoElement.pause();
                        });
                    }
                });
            });
        };
        const createButtons = (buttonClass, appearance) => {

            const createButton = (buttonClass, type, label) => {
                let button = document.createElement('button');
                button.classList.add(buttonClass, 'video-button');
                button.dataset.actionType = type;
                let innerButton = document.createElement('span');
                innerButton.innerHTML = label;
                innerButton.classList.add('sr-only');
                button.appendChild(innerButton);

                if (appearance === 'new') {
                    if (type === 'play') {
                        button.insertAdjacentHTML('beforeend', '\u003Csvg\u0020xmlns\u003D\u0022http\u003A\u002F\u002Fwww.w3.org\u002F2000\u002Fsvg\u0022\u0020viewBox\u003D\u00220\u00200\u002011\u002016\u0022\u0020width\u003D\u002216\u0022\u0020height\u003D\u002216\u0022\u0020style\u003D\u0022transform\u003A\u0020scale\u00280.9\u0029\u0022\u0020role\u003D\u0022img\u0022\u003E\u003Cpath\u0020fill\u003D\u0022currentColor\u0022\u0020d\u003D\u0022M11\u00207.9\u00200\u002015.8V0Z\u0022\u0020data\u002Dname\u003D\u0022Pfad\u0020118064\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020d\u003D\u0022M0\u00200h11v16H0z\u0022\u0020data\u002Dname\u003D\u0022Rechteck\u00203431\u0022\u002F\u003E\u003Ctitle\u003Eplay\u003C\u002Ftitle\u003E\u003C\u002Fsvg\u003E');
                    } else if (type === 'pause') {
                        button.classList.add(`hide`);
                        button.insertAdjacentHTML('beforeend', '\u003Csvg\u0020xmlns\u003D\u0022http\u003A\u002F\u002Fwww.w3.org\u002F2000\u002Fsvg\u0022\u0020viewBox\u003D\u00220\u00200\u002011.001\u002016\u0022\u0020width\u003D\u002216\u0022\u0020height\u003D\u002216\u0022\u0020style\u003D\u0022transform\u003A\u0020scale\u00280.9\u0029\u0022\u0020role\u003D\u0022img\u0022\u003E\u003Cpath\u0020fill\u003D\u0022currentColor\u0022\u0020d\u003D\u0022M0\u00200h4v16H0zm7.001\u00200h4v16h\u002D4z\u0022\u002F\u003E\u003Ctitle\u003Epause\u003C\u002Ftitle\u003E\u003C\u002Fsvg\u003E');
                    } else if (type === 'mute') {
                        button.insertAdjacentHTML('beforeend', '\u003Csvg\u0020xmlns\u003D\u0022http\u003A\u002F\u002Fwww.w3.org\u002F2000\u002Fsvg\u0022\u0020viewBox\u003D\u00220\u00200\u002026.427\u002017.713\u0022\u0020width\u003D\u002216\u0022\u0020height\u003D\u002216\u0022\u0020style\u003D\u0022transform\u003A\u0020scale\u00281.3\u0029\u0022\u0020role\u003D\u0022img\u0022\u003E\u003Cpath\u0020fill\u003D\u0022currentColor\u0022\u0020d\u003D\u0022M11.314\u00208.837V.3a.3.3\u00200\u00200\u00200\u002D.481\u002D.235l\u002D5.89\u00204.6a.3.3\u00200\u00200\u00201\u002D.183.063H.3a.3.3\u00200\u00200\u00200\u002D.3.3v7.624a.3.3\u00200\u00200\u00200\u0020.3.3h4.456a.3.3\u00200\u00200\u00201\u0020.184.064l5.891\u00204.639a.3.3\u00200\u00200\u00200\u0020.482\u002D.234Z\u0022\u0020data\u002Dname\u003D\u0022Pfad\u00201963\u0022\u002F\u003E\u003Cg\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022currentColor\u0022\u0020stroke\u002Dlinecap\u003D\u0022round\u0022\u0020data\u002Dname\u003D\u0022Gruppe\u002042954\u0022\u003E\u003Cpath\u0020d\u003D\u0022m16.28\u00204.46\u00209.44\u00209.44\u0022\u0020data\u002Dname\u003D\u0022Linie\u0020138\u0022\u002F\u003E\u003Cpath\u0020d\u003D\u0022m16.28\u002013.901\u00209.44\u002D9.44\u0022\u0020data\u002Dname\u003D\u0022Linie\u0020139\u0022\u002F\u003E\u003C\u002Fg\u003E\u003Ctitle\u003Emute\u003C\u002Ftitle\u003E\u003C\u002Fsvg\u003E');
                    } else {
                        button.classList.add(`hide`);
                        button.insertAdjacentHTML('beforeend', '\u003Csvg\u0020xmlns\u003D\u0022http\u003A\u002F\u002Fwww.w3.org\u002F2000\u002Fsvg\u0022\u0020viewBox\u003D\u00220\u00200\u002026.427\u002017.713\u0022\u0020width\u003D\u002216\u0022\u0020height\u003D\u002216\u0022\u0020style\u003D\u0022transform\u003A\u0020scale\u00281.3\u0029\u0022\u0020role\u003D\u0022img\u0022\u003E\u003Cpath\u0020fill\u003D\u0022currentColor\u0022\u0020d\u003D\u0022M11.314\u00208.836V.299a.3.3\u00200\u00200\u00200\u002D.481\u002D.235l\u002D5.89\u00204.6a.3.3\u00200\u00200\u00201\u002D.183.063H.3a.3.3\u00200\u00200\u00200\u002D.3.3v7.624a.3.3\u00200\u00200\u00200\u0020.3.3h4.456a.3.3\u00200\u00200\u00201\u0020.184.064l5.891\u00204.639a.3.3\u00200\u00200\u00200\u0020.482\u002D.234Z\u0022\u0020data\u002Dname\u003D\u0022Pfad\u00201963\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022currentColor\u0022\u0020stroke\u002Dlinecap\u003D\u0022round\u0022\u0020d\u003D\u0022M14.439\u00206.018a4\u00204\u00200\u00200\u00201\u00201.659\u00203.085\u00203.94\u00203.94\u00200\u00200\u00201\u002D1.538\u00203.236\u0022\u0020data\u002Dname\u003D\u0022Pfad\u00201964\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022currentColor\u0022\u0020stroke\u002Dlinecap\u003D\u0022round\u0022\u0020d\u003D\u0022M16.113\u00202.97a7.85\u00207.85\u00200\u00200\u00201\u00203.259\u00206.06\u00207.74\u00207.74\u00200\u00200\u00201\u002D3.021\u00206.357\u0022\u0020data\u002Dname\u003D\u0022Pfad\u00201965\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022currentColor\u0022\u0020stroke\u002Dlinecap\u003D\u0022round\u0022\u0020d\u003D\u0022M18.56.853a10.54\u002010.54\u00200\u00200\u00201\u00204.373\u00208.131\u002010.38\u002010.38\u00200\u00200\u00201\u002D4.053\u00208.529\u0022\u0020data\u002Dname\u003D\u0022Pfad\u00201966\u0022\u002F\u003E\u003Ctitle\u003Eunmute\u003C\u002Ftitle\u003E\u003C\u002Fsvg\u003E');
                    }
                } else {
                    if (type === 'play') {
                        button.insertAdjacentHTML('beforeend', '\u003Csvg\u0020xmlns\u003D\u0022http\u003A\u002F\u002Fwww.w3.org\u002F2000\u002Fsvg\u0022\u0020viewBox\u003D\u00220\u00200\u002045\u002045\u0022\u0020role\u003D\u0022img\u0022\u003E\u003Ccircle\u0020cx\u003D\u002222.5\u0022\u0020cy\u003D\u002222.5\u0022\u0020r\u003D\u002222.5\u0022\u0020fill\u003D\u0022currentColor\u0022\u002F\u003E\u003Cg\u0020fill\u003D\u0022none\u0022\u003E\u003Cpath\u0020d\u003D\u0022M30.213\u002022.418\u002019.15\u002030.361V14.475Z\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022\u0023fff\u0022\u0020d\u003D\u0022m28.498\u002022.418\u002D8.348\u002D5.994v11.988zm1.715\u00200L19.15\u002030.361V14.475z\u0022\u002F\u003E\u003C\u002Fg\u003E\u003Ctitle\u003Eplay\u002Dbutton\u003C\u002Ftitle\u003E\u003C\u002Fsvg\u003E');
                    } else if (type === 'pause') {
                        button.classList.add(`hide`);
                        button.insertAdjacentHTML('beforeend', '\u003Csvg\u0020xmlns\u003D\u0022http\u003A\u002F\u002Fwww.w3.org\u002F2000\u002Fsvg\u0022\u0020viewBox\u003D\u00220\u00200\u002045\u002045\u0022\u0020class\u003D\u0022scale\u002D90\u0022\u0020role\u003D\u0022img\u0022\u003E\u003Ccircle\u0020cx\u003D\u002222.5\u0022\u0020cy\u003D\u002222.5\u0022\u0020r\u003D\u002222.5\u0022\u0020fill\u003D\u0022currentColor\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022\u0023fff\u0022\u0020d\u003D\u0022M19.701\u002014.5v16m5.6\u002D16v16\u0022\u002F\u003E\u003Ctitle\u003Epause\u002Dbutton\u003C\u002Ftitle\u003E\u003C\u002Fsvg\u003E');
                    } else if (type === 'mute') {
                        button.insertAdjacentHTML('beforeend', '\u003Csvg\u0020xmlns\u003D\u0022http\u003A\u002F\u002Fwww.w3.org\u002F2000\u002Fsvg\u0022\u0020viewBox\u003D\u00220\u00200\u002045\u002045\u0022\u0020role\u003D\u0022img\u0022\u003E\u003Ccircle\u0020cx\u003D\u002222.5\u0022\u0020cy\u003D\u002222.5\u0022\u0020r\u003D\u002222.5\u0022\u0020fill\u003D\u0022currentColor\u0022\u0020data\u002Dname\u003D\u0022Ellipse\u0020143\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022\u0023fff\u0022\u0020stroke\u002Dlinecap\u003D\u0022round\u0022\u0020stroke\u002Dlinejoin\u003D\u0022round\u0022\u0020d\u003D\u0022M22.374\u002014.51c\u002D5.78\u00204.122\u002D5.9\u00204.142\u002D5.9\u00204.142h\u002D4.46v7.3h4.461l5.9\u00204.177Z\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022\u0023fff\u0022\u0020stroke\u002Dlinecap\u003D\u0022round\u0022\u0020d\u003D\u0022m26.996\u002018.912\u00206.813\u00206.813m\u002D6.813\u00200\u00206.813\u002D6.813\u0022\u002F\u003E\u003Ctitle\u003Emute\u002Dbutton\u003C\u002Ftitle\u003E\u003C\u002Fsvg\u003E');
                    } else {
                        button.classList.add(`hide`);
                        button.insertAdjacentHTML('beforeend', '\u003Csvg\u0020xmlns\u003D\u0022http\u003A\u002F\u002Fwww.w3.org\u002F2000\u002Fsvg\u0022\u0020viewBox\u003D\u00220\u00200\u002045\u002045\u0022\u0020role\u003D\u0022img\u0022\u003E\u003Ccircle\u0020cx\u003D\u002222.5\u0022\u0020cy\u003D\u002222.5\u0022\u0020r\u003D\u002222.5\u0022\u0020fill\u003D\u0022currentColor\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022\u0023fff\u0022\u0020stroke\u002Dlinecap\u003D\u0022round\u0022\u0020stroke\u002Dlinejoin\u003D\u0022round\u0022\u0020d\u003D\u0022M22.354\u002014.496c\u002D5.778\u00204.119\u002D5.891\u00204.138\u002D5.891\u00204.138h\u002D4.459v7.3h4.457l5.892\u00204.169Z\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022\u0023fff\u0022\u0020stroke\u002Dlinecap\u003D\u0022round\u0022\u0020d\u003D\u0022M25.053\u002019.78a3.55\u00203.55\u00200\u00200\u00201\u00201.473\u00202.738\u00203.5\u00203.5\u00200\u00200\u00201\u002D1.365\u00202.872m1.376\u002D8.315a6.97\u00206.97\u00200\u00200\u00201\u00202.892\u00205.378\u00206.87\u00206.87\u00200\u00200\u00201\u002D2.68\u00205.642\u0022\u002F\u003E\u003Cpath\u0020fill\u003D\u0022none\u0022\u0020stroke\u003D\u0022\u0023fff\u0022\u0020stroke\u002Dlinecap\u003D\u0022round\u0022\u0020d\u003D\u0022M28.71\u002015.196a9.35\u00209.35\u00200\u00200\u00201\u00203.881\u00207.216\u00209.22\u00209.22\u00200\u00200\u00201\u002D3.6\u00207.569\u0022\u002F\u003E\u003Ctitle\u003Eunmute\u002Dbutton\u003C\u002Ftitle\u003E\u003C\u002Fsvg\u003E');
                    }
                }

                return button;
            }

            let buttons = {};
            buttons['mute'] = createButton(buttonClass, 'mute', 'Mute');
            buttons['unmute'] = createButton(buttonClass, 'unmute', 'Unmute');
            buttons['play'] = createButton(buttonClass, 'play', 'Play');
            buttons['pause'] = createButton(buttonClass, 'pause', 'Pause');

            return buttons;
        };

        window.addEventListener('DOMContentLoaded', () => {
            const videoWrapperElements = document.querySelectorAll(
                `[data-content-type="wmf-video"]`
            );

            if (videoWrapperElements.length > 0) {
                initVideos(videoWrapperElements);
            }
        });
    })();
