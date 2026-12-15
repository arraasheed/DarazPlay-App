(function (window) {
    class rewardSystemPop {
        constructor(options = {}) {
            this.options = Object.assign({
                initRight: 10,
                initBottom: 240,
                token: "",
                lang: "en",
            }, options);
            this.initialHeight = window.visualViewport?.height || window.innerHeight;
            this.mainUrl = "https://rewardcdn.monopolygaming.top";
            this.baseUrl = this.mainUrl + "/web-mobile2/index.html";
            this.delayClickBo = true;
            this.createBtnBo=false;
            this.jsonCache = {};
            this.CACHE_DURATION = 60 * 1000;
            this.parseJWT();
        }

        updatePopData(data) {
            this.options.token = data.token;
            if (data.lang) {
                this.options.lang = data.lang;
            }
            this.parseJWT();
        }

        parseJWT() {
            let token = this.options.token;
            if (token == "") return;
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(
                atob(base64)
                    .split('')
                    .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                    .join('')
            );
            this.options.pid = JSON.parse(jsonPayload).pid;
            this.options.currency = JSON.parse(jsonPayload).currency;
            if (this.options.token && this.options.token != "" && !this.createBtnBo) {
                this.createBtnBo = true;
                this.initBtn();

                let currency = 0;
                const currencies = ["", "BDT", "INR", "PHP", "VND", "MMK", "USD", "USDT", "NPR", "PKR", "AED", "THB", "LKR"];
                if (this.options.currency) {
                    const idx = currencies.findIndex(c => c === String(this.options.currency).toUpperCase());
                    currency = idx >= 0 ? idx : 1;
                } else {
                    currency = 1;
                }
                this.fetchJSONSafe('https://testadmin.monopolygaming.com/onoff/' + this.options.pid + '/' + currency + '.json')
                    .then(data => {
                        if (data && data.sign && data.sign.visible == 1) {
                            this.dailyVisible = true;
                            if(this.yanchiShowBo){
                                this.dailyrewordBtnElement.style.display = 'block';
                            }
                        }else{
                            this.dailyVisible = false;
                        }
                    })
                    .catch(err => {
                        console.error('errrr:', err);
                    });
                }
        }

        showBtn() {
            this.showAllBtnBo = true;
            this.spinWinBtnElement.style.display = 'block';
            if (this.dailyVisible) {
                this.dailyrewordBtnElement.style.display = 'block';
            } else {
                this.dailyrewordBtnElement.style.display = 'none';
            }
        }

        hideBtn() {
            this.spinWinBtnElement.style.display = 'none';
            this.dailyrewordBtnElement.style.display = 'none';
        }

        changeBtnPos(right, bottom) {
            const DEFAULT_OFFSET = 20;
            const bottomValue = bottom > 0 ? bottom : DEFAULT_OFFSET;
            const rightValue = right > 0 ? right : DEFAULT_OFFSET;

            const floatWidget = document.querySelector('.cxgenie-chat-button');

            if (!this.options.brandDomain || !this.options.brandDomain.includes("betjili")) {
                this.spinWinBtnElement.style.bottom = "260px";
                this.spinWinBtnElement.style.right = "30px";
                if(this.dailyrewordBtnElement){
                    this.dailyrewordBtnElement.style.position = 'fixed';
                    this.dailyrewordBtnElement.style.bottom =  "160px";
                    this.dailyrewordBtnElement.style.right =  "30px";
                }
            } else {
                if ((this.isIOS()) && floatWidget) {
                    const rect = floatWidget.getBoundingClientRect();
                    let topValue = rect.top - 90; 
                    this.dailyrewordBtnElement.style.position = 'fixed';
                    this.dailyrewordBtnElement.style.top = `${topValue }px`;
                    this.dailyrewordBtnElement.style.right = `${rightValue + 29}px`;

                    
                    this.spinWinBtnElement.style.position = 'fixed';
                    this.spinWinBtnElement.style.top = `${topValue -100}px`;
                    this.spinWinBtnElement.style.right = `${rightValue+25}px`;
                } else {
                    
                    this.dailyrewordBtnElement.style.bottom = `${(bottomValue -80)}px`;
                    this.dailyrewordBtnElement.style.right = `${rightValue + 29}px`;

                    this.spinWinBtnElement.style.bottom = `${(bottomValue+4)}px`;
                    this.spinWinBtnElement.style.right = `${rightValue + 25}px`;
                }
            }
        }

        createButton() {
            this.rewardSystemWrapper = document.createElement('div');
            this.rewardSystemWrapper.className = 'rewardSystem'; 
 
            this.dailyrewordBtnElement = document.createElement('div');
            this.dailyrewordBtnElement.className = 'floating_dailyreword_button';
            
            this.dailyrewordBtnElement.innerHTML = `
                <img src="${this.mainUrl}/btn_dailyreword.gif" alt="dailyrewordBtn" class="dailyreword_button-image">
            `;
            
            this.dailyrewordBtnElement.style.background = 'transparent';
            this.dailyrewordBtnElement.style.border = 'none';
            this.rewardSystemWrapper.appendChild(this.dailyrewordBtnElement);

            this.spinWinBtnElement = document.createElement('div');
            this.spinWinBtnElement.className = 'floating_spinWin_button';
            this.spinWinBtnElement.innerHTML = `
                <img src="${this.mainUrl}/spinwin.gif" alt="spinWin_Btn" class="button-image">
                <button class="close-button" style="display:none;">&times;</button>
            `;
            this.spinWinBtnElement.style.background = 'transparent';
            this.spinWinBtnElement.style.border = 'none';
            this.rewardSystemWrapper.appendChild(this.spinWinBtnElement);

            document.body.appendChild(this.rewardSystemWrapper);

            this.addEventListeners();

            this.fullButton = document.createElement('div');
            this.fullButton.className = 'fullscreenButton';
            this.fullButton.style.backgroundColor = 'transparent';
            this.fullButton.innerHTML = `
    <button id="fullscreenButton"></button>
`;
            this.fullButton.style.zIndex = '2000';
            this.rewardSystemWrapper.appendChild(this.fullButton);
            this.hideFullButton();

            this.applyHtml();
            this.applyStyles();
            if (!this.dailyVisible) {
                this.dailyrewordBtnElement.style.display = 'none';
            }
            
            const spinImg = this.spinWinBtnElement.querySelector('.button-image');
            let dailyImg;
            const transparentPlaceholder = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

            this.setupImage(spinImg, `${this.mainUrl}/spinwin.gif`, transparentPlaceholder, 10);
            dailyImg = this.dailyrewordBtnElement.querySelector('.dailyreword_button-image');
               
            this.setupImage(dailyImg, `${this.mainUrl}/btn_dailyreword.gif`, transparentPlaceholder, 10);
        }


        initBtn() {
            this.createButton();
            this.initMessageListener();
            this.changeBtnPos(10, 220);
            this.spinWinBtnElement.style.display = 'none';
            if(this.dailyrewordBtnElement)
                this.dailyrewordBtnElement.style.display = 'none';
            if (!window.spinWinIsOne) {
                window.spinWinIsOne = true;
                setTimeout(() => {
                    const popup = document.querySelector('.floating-window');
                    if (popup.style.zIndex == 0 || popup.style.zIndex == "0" && popup.style.display == 'none') {
                        this.hidePopup();
                    }
                }, 25000);
                setTimeout(() => {
                    this.showPopup({ type: 0 }, false);
                }, 1000);
            }

            setTimeout(() => {
                this.yanchiShowBo=true;
                this.showBtn();
            }, 2000);
        }


        applyHtml() {
            const popupHtml = `
            <div class="floating-window">
                <iframe class="floating-window-iframe" src="about:blank"  allowfullscreen="true" webkit-overflow-scrolling="touch"></iframe>
            </div>
        `;
            this.rewardSystemWrapper.insertAdjacentHTML('beforeend', popupHtml);
        }

        showPopup(original, isPop = true) {
            let newUtr = this.baseUrl;
            let gameType = 0;
            if (original && (original.type == 0 || original.type > 0)) {
                gameType = original.type;
            }

            const base = this.baseUrl;
            let urlObj;
            urlObj = new URL(base);
            urlObj.searchParams.set('token', this.options.token);
            urlObj.searchParams.set('gameType', String(gameType));
            urlObj.searchParams.set('tag', 1);
            if (this.options.lang && this.options.lang != "") {
                urlObj.searchParams.set('lang', this.options.lang);
            } else {
                urlObj.searchParams.set('lang', "en");
            }
            if (!isPop) {
                urlObj.searchParams.set('isPop', 1);
            }
            newUtr = urlObj.toString();

            this.rewardSystemUrl = newUtr;
            const popup = document.querySelector('.floating-window');
            const iframe = popup.querySelector('.floating-window-iframe');
            if (iframe) {
                iframe.src = this.rewardSystemUrl;
            }

            if (isPop) {
                const styleElement = document.getElementById('reward-style');
                if (styleElement && !styleElement.textContent.includes('html, body { overflow: hidden')) {
                    styleElement.textContent += `
                    html, body {
                        overflow: hidden !important;
                        height: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        scrollbar-width: none !important;
                        -ms-overflow-style: none !important;
                    }
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar {
                        display: none !important;
                    }
                `;
                }
                popup.style.zIndex = '9000';
                if (gameType == 0 || gameType == 1 || gameType == 2 || gameType == 6) {
                    popup.style.background = 'rgba(0, 0, 0, 0.6)';
                } else {
                    popup.style.background = 'rgba(0, 0, 0, 1)';
                }
            } else {
                popup.style.zIndex = '0';
                popup.style.background = 'rgba(0, 0, 0, 0)';
                popup.style.display = 'none'; // 
            }
            setTimeout(() => {
                if (isPop) {
                    popup.style.display = 'block';
                } else {
                }
            }, 500)
        }

        // 
        hidePopup() {
            const popup = document.querySelector('.floating-window');
            if (!popup) return;
            const iframe = popup.querySelector('.floating-window-iframe');
            if (iframe) {
                iframe.src = 'about:blank';
            }
            popup.style.display = 'none';
            this.hideFullButton();

            const styleElement = document.getElementById('reward-style');
            if (styleElement) {
                styleElement.textContent = styleElement.textContent.replace(/html, body\s*\{[^}]*?\}\s*html::\-webkit\-scrollbar,[\s\S]*?body::\-webkit\-scrollbar\s*\{[^}]*?\}/g, '');
            }
        }

        showFullButton() {
            if (this.fullButton) {
                this.fullButton.style.display = 'block';
            }
        }

        hideFullButton() {
            if (this.fullButton) {
                this.fullButton.style.display = 'none';
            }
        }

        delayClick() {
            this.delayClickBo = false;
            setTimeout(() => {
                this.delayClickBo = true;
            }, 500);
        }
        addEventListeners() {
            let dailyrewordbuttonImage;
            dailyrewordbuttonImage = this.dailyrewordBtnElement.querySelector('.dailyreword_button-image');
            const spinWin = this.spinWinBtnElement.querySelector('.button-image');

            spinWin.addEventListener('click', () => {
                if (!this.delayClickBo) return;
                this.delayClick();
                this.showPopup({ type: 4 });
                this.showFullButton();
            });
            dailyrewordbuttonImage.addEventListener('click', () => {
                if (!this.delayClickBo) return;
                this.delayClick();
                this.showPopup({ type: 0 });
                this.showFullButton();
            });
        }

        // 绑定图片的预加载/错误重试与回退逻辑
        setupImage(imgElement, src, fallbackSrc, maxRetries = 2) {
            if (!imgElement) return;

            if (imgElement.dataset && imgElement.dataset.managed) return;
            if (imgElement.dataset) imgElement.dataset.managed = '1';

            let attempts = 0;

            const tryLoad = () => {
                attempts++;
                const tester = new Image();
                let timedOut = false;
                const timeout = 7000; // ms
                const timeoutId = setTimeout(() => {
                    timedOut = true;
                    try { tester.src = ''; } catch (e) { }
                    handleError(new Error('timeout'));
                }, timeout);

                tester.onload = () => {
                    clearTimeout(timeoutId);
                    if (timedOut) return;
                    try { imgElement.src = src; } catch (e) { imgElement.setAttribute('src', src); }
                    handleSuccess();
                };

                tester.onerror = (ev) => {
                    clearTimeout(timeoutId);
                    if (timedOut) return;
                    handleError(ev && ev.error ? ev.error : new Error('image error'));
                };

                try {
                    tester.src = src;
                } catch (e) {
                    clearTimeout(timeoutId);
                    handleError(e);
                }
            };

            const handleSuccess = () => {
                // 恢复按钮显示：先兼容性检查 closest，然后确保容器可见
                if (!imgElement) return;
                if (typeof imgElement.closest === 'function') {
                    const btn = imgElement.closest('div');
                    if (btn) {
                        if (btn.className != "floating_dailyreword_button" && this.showAllBtnBo) {
                            btn.style.display = 'block';
                        } else {
                            btn.style.display = 'none';
                        }
                    }
                } else {
                    // 兼容旧浏览器：向上查找最近的 div 并显示
                    let parent = imgElement.parentElement;
                    while (parent && parent.tagName !== 'DIV') parent = parent.parentElement;
                    if (parent) {
                        if (parent.className != "floating_dailyreword_button" && this.showAllBtnBo) {
                            parent.style.display = 'block';
                        } else {
                            parent.style.display = 'none';
                        }
                    }
                }
            };

            const handleError = (err) => {
                if (attempts <= maxRetries) {
                    setTimeout(tryLoad, 600 * attempts);
                    imgElement.src = fallbackSrc;
                    const btn = imgElement.closest && imgElement.closest('div');
                    if (btn) btn.style.display = 'none';
                    return;
                }

                if (fallbackSrc) {
                    try {
                        imgElement.src = fallbackSrc;
                        const btn = imgElement.closest && imgElement.closest('div');
                        if (btn) btn.style.display = 'none';
                    } catch (e) {
                        imgElement.setAttribute('src', fallbackSrc);
                    }
                }
            };

            tryLoad();
        }


        // 
        isMobile() {
            const userAgent = navigator.userAgent.toLowerCase();
            return /android|blackberry|windows phone|webos/.test(userAgent);
        }

        isIOS() {
            return /iPhone|iPad|iPod/i.test(navigator.userAgent);
        }

        fetchJSONSafe(url, retries = 3) {
            const now = Date.now();

            // 如果缓存有效，直接返回缓存数据
            if (this.jsonCache[url] && now - this.jsonCache[url].timestamp < this.CACHE_DURATION) {
                return Promise.resolve(this.jsonCache[url].data);
            }
            let self = this;

            return new Promise((resolve, reject) => {
                function attempt(remaining) {
                    const tsUrl = url + (url.includes('?') ? '&' : '?') + '_t=' + Date.now();
                    fetch(tsUrl, { cache: "no-store" })
                        .then(response => {
                            if (!response.ok) {
                                throw { type: 'http', status: response.status, message: `HTTP error ${response.status}` };
                            }
                            // 尝试解析 JSON
                            return response.text().then(text => {
                                try {
                                    return JSON.parse(text);
                                } catch (parseErr) {
                                    throw { type: 'parse', message: 'JSON parseErr', raw: text };
                                }
                            });
                        })
                        .then(data => {
                            self.jsonCache[url] = { timestamp: Date.now(), data };
                            resolve(data);
                        })
                        .catch(err => {
                            if (err.type === 'http') {
                                console.warn(`HTTP   ${remaining - 1}:`, err.status);
                            } else if (err.type === 'parse') {
                                console.warn(`JSON   ${remaining - 1}:`, err.message);
                                console.log('content:', err.raw);
                            } else {
                                console.warn(`err ${remaining - 1}:`, err);
                            }

                            if (remaining > 1) {
                                setTimeout(() => attempt(remaining - 1), 3000);
                            } else {
                                reject(new Error(`jsonerr ${retries} `));
                            }
                        });
                }

                attempt(retries);
            });
        }

        initMessageListener() {
            window.addEventListener('message', (event) => {
                if (!event.data) {
                    console.warn('');
                    return;
                }

                try {
                    let messageData = event;
                    if (messageData.data.message == "close") {//
                        this.hidePopup();
                    } else if (messageData.data.message == "toLogin") {
                        this.hidePopup();
                    } else if (messageData.data.message == "toAuthentication") {
                        this.hidePopup();
                    }
                } catch (error) { 
                }
            });
        }

        applyStyles() {
            const styles = `
             .fullscreenButton {
                position: absolute;
                width: 100%;
                height: 100%;
                align-items: center;
                background-color: transparent;
            }
            .floating_spinWin_button {
                 position: fixed;
                right: 20px;
                z-index: 50;
                padding: 0;
                margin: 0;
                background: none;
                border: none;
                border-radius: 0;
                box-shadow: none;
                display: block;
            }
            
            .floating_dailyreword_button {
                position: fixed;
                bottom: 20px;
                right: 20px;
                z-index: 50;
                padding: 0;
                margin: 0;
                background: none;
                border: none;
                border-radius: 0;
                box-shadow: none;
                 width: 60px;
                height: 60px;
            }
            .button-image {
               width: 65px;
                height: 65px;
                border-radius: 0px;
            }
            .dailyreword_button-image {
                width: 100%;
                height: 100%;
                border-radius: 0px;
            }
            .close-button {
                position: absolute;
                top: -10px;
                right: -10px;
                width: 24px;
                height: 24px;
                border-radius: 50%;
                background-color: #ff4444;
                color: white;
                border: none;
                font-size: 16px;
                cursor: pointer;
                display: flex;
                justify-content: center;
                align-items: center;
                transition: background-color 0.3s ease;
            }
        .floating-window {
            display: none; 
            position: fixed;
            top: 0%;
            left: 0%;
            width: 100%;
            height: 100%;
            background:  rgba(0,0,0,0.6);
            box-shadow: 0 0 10px rgba(0,0,0,0.3);
            z-index: 1000;
            border-radius: 0px;
        }

        .floating-window-iframe {
            width: 100%;
            height: 100%;
            border: none;
        }
        `;
            const styleElement = document.createElement('style');
            styleElement.id = 'reward-style';
            styleElement.textContent = styles;
            document.head.appendChild(styleElement);
        }

        destroy() {
            // 移除 message 监听与视口监听
            try { window.removeEventListener('message', this._onMessage); } catch (e) { }
            try {
            } catch (e) { }
            try { window.removeEventListener('resize', this._viewportHandler); } catch (e) { }

            // 清理 iframe
            const iframe = document.querySelector('.floating-window-iframe');
            if (iframe) {
                try {
                    iframe.contentWindow?.postMessage({ type: 'DESTROY_GAME', data: { action: 'destroy' } }, '*');
                } catch (error) { /* ignore */ }
                try { iframe.src = 'about:blank'; } catch (e) { }
            }

            // 移除主容器
            if (this.rewardSystemWrapper && this.rewardSystemWrapper.parentNode) {
                this.rewardSystemWrapper.parentNode.removeChild(this.rewardSystemWrapper);
            } else {
                const wrapper = document.querySelector('.rewardSystem');
                if (wrapper && wrapper.parentNode) wrapper.parentNode.removeChild(wrapper);
            }

            // 移除样式
            const styleElement = document.getElementById('reward-style');
            if (styleElement && styleElement.parentNode) styleElement.parentNode.removeChild(styleElement);

            // 清理内部引用
            this.rewardSystemUrl = null;
            this.rewardSystemWrapper = null;
            this.spinWinBtnElement = null;
            this.dailyrewordBtnElement = null;
            // this.yebBtnElement = null;
            this.fullButton = null;

        }
    }
    // 
    window.Mono_rewardSystemPop = rewardSystemPop;

})(window);