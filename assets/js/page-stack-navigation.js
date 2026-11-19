(function () {
	'use strict';

	var config = window.CPSN_DATA || {};
	var duration = Number(config.duration) || 520;
	var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var transitionTime = reducedMotion ? 30 : duration;
	var root = document.getElementById('cpsn-root');

	if (!root) {
		return;
	}

	var html = document.documentElement;
	var flyout = root.querySelector('.cpsn__flyout');
	var closeButton = root.querySelector('.cpsn__close');
	var stage = root.querySelector('.cpsn__stage');
	var card = root.querySelector('.cpsn__card');
	var cardContent = root.querySelector('.cpsn__card-content');
	var mobileToggle = root.querySelector('.cpsn__mobile-toggle');
	var triggers = Array.prototype.slice.call(root.querySelectorAll('.cpsn__trigger'));
	var panels = Array.prototype.slice.call(root.querySelectorAll('.cpsn__flyout-panel'));
	var pageRoot = null;
	var placeholder = null;
	var originalParent = null;
	var originalNextSibling = null;
	var savedScrollY = 0;
	var restoreTimer = null;
	var focusTimer = null;
	var lastFocused = null;
	var activeTrigger = null;
	var activePanel = null;
	var previousAttributes = null;
	var isOpen = false;

	if (!flyout || !closeButton || !stage || !card || !cardContent || !triggers.length || !panels.length) {
		return;
	}

	function positionRoot() {
		if (root.parentNode !== document.body) {
			return;
		}

		var adminBar = document.getElementById('wpadminbar');
		var target = adminBar ? adminBar.nextSibling : document.body.firstChild;
		if (target !== root) {
			document.body.insertBefore(root, target);
		}
	}

	function queryPageRoot() {
		var selector = config.rootSelector || 'body > .elementor, body > .wp-site-blocks, body > #page, body > .site, body > main';

		try {
			var match = document.querySelector(selector);
			if (match && !root.contains(match) && match !== root) {
				return match;
			}
		} catch (error) {
			// Continue with conservative fallbacks if an administrator saved an invalid selector.
		}

		return document.querySelector('body > .elementor, body > .wp-site-blocks, body > #page, body > .site, body > main');
	}

	function saveAttributeState(element) {
		return {
			ariaHidden: element.hasAttribute('aria-hidden') ? element.getAttribute('aria-hidden') : null,
			hadAriaHidden: element.hasAttribute('aria-hidden'),
			hadInert: element.hasAttribute('inert')
		};
	}

	function restoreAttributeState(element, state) {
		if (!element || !state) {
			return;
		}

		if (state.hadAriaHidden) {
			element.setAttribute('aria-hidden', state.ariaHidden || 'true');
		} else {
			element.removeAttribute('aria-hidden');
		}

		if (!state.hadInert) {
			element.removeAttribute('inert');
		}
	}

	function prepareCard() {
		pageRoot = queryPageRoot();
		if (!pageRoot) {
			return false;
		}

		savedScrollY = window.scrollY || window.pageYOffset || 0;
		originalParent = pageRoot.parentNode;
		originalNextSibling = pageRoot.nextSibling;
		previousAttributes = saveAttributeState(pageRoot);

		placeholder = document.createElement('div');
		placeholder.className = 'cpsn__placeholder';
		placeholder.style.height = Math.max(pageRoot.scrollHeight, pageRoot.getBoundingClientRect().height) + 'px';
		placeholder.setAttribute('aria-hidden', 'true');
		originalParent.insertBefore(placeholder, pageRoot);

		var rootBackground = window.getComputedStyle(pageRoot).backgroundColor;
		var bodyBackground = window.getComputedStyle(document.body).backgroundColor;
		card.style.backgroundColor = rootBackground && rootBackground !== 'rgba(0, 0, 0, 0)' ? rootBackground : bodyBackground;

		cardContent.appendChild(pageRoot);
		cardContent.style.transform = 'translate3d(0, -' + savedScrollY + 'px, 0)';
		pageRoot.setAttribute('aria-hidden', 'true');
		pageRoot.setAttribute('inert', '');
		html.classList.add('cpsn-has-card');
		return true;
	}

	function restoreCard() {
		if (pageRoot && originalParent) {
			if (originalNextSibling && originalNextSibling.parentNode === originalParent) {
				originalParent.insertBefore(pageRoot, originalNextSibling);
			} else if (placeholder && placeholder.parentNode === originalParent) {
				originalParent.insertBefore(pageRoot, placeholder);
			} else {
				originalParent.appendChild(pageRoot);
			}

			restoreAttributeState(pageRoot, previousAttributes);
		}

		if (placeholder && placeholder.parentNode) {
			placeholder.parentNode.removeChild(placeholder);
		}

		cardContent.style.transform = '';
		card.style.backgroundColor = '';
		html.classList.remove('cpsn-has-card', 'cpsn-preparing', 'cpsn-open', 'cpsn-closing', 'cpsn-lock');
		window.scrollTo(0, savedScrollY);

		pageRoot = null;
		placeholder = null;
		originalParent = null;
		originalNextSibling = null;
		previousAttributes = null;
		isOpen = false;
	}

	function closeMobileMenu() {
		root.classList.remove('cpsn-mobile-open');
		if (mobileToggle) {
			mobileToggle.setAttribute('aria-expanded', 'false');
			mobileToggle.setAttribute('aria-label', mobileToggle.dataset.openLabel || 'Open navigation');
		}
	}

	function toggleMobileMenu() {
		var willOpen = !root.classList.contains('cpsn-mobile-open');
		root.classList.toggle('cpsn-mobile-open', willOpen);
		mobileToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
		mobileToggle.setAttribute('aria-label', willOpen ? (mobileToggle.dataset.closeLabel || 'Close navigation') : (mobileToggle.dataset.openLabel || 'Open navigation'));
	}

	function activatePanel(trigger) {
		var panelId = trigger.getAttribute('data-cpsn-panel');
		var panel = panelId ? document.getElementById(panelId) : null;
		if (!panel || !root.contains(panel)) {
			return false;
		}

		triggers.forEach(function (item) {
			item.setAttribute('aria-expanded', item === trigger ? 'true' : 'false');
		});
		panels.forEach(function (item) {
			var active = item === panel;
			item.classList.toggle('is-active', active);
			item.setAttribute('aria-hidden', active ? 'false' : 'true');
		});

		activeTrigger = trigger;
		activePanel = panel;
		return true;
	}

	function openFlyout(trigger) {
		if (isOpen || !activatePanel(trigger)) {
			return;
		}

		lastFocused = trigger;
		if (!prepareCard()) {
			return;
		}

		isOpen = true;
		closeMobileMenu();
		flyout.setAttribute('aria-hidden', 'false');
		stage.setAttribute('aria-hidden', 'false');
		html.classList.add('cpsn-lock', 'cpsn-preparing');

		window.requestAnimationFrame(function () {
			window.requestAnimationFrame(function () {
				html.classList.remove('cpsn-preparing');
				html.classList.add('cpsn-open');
				window.clearTimeout(focusTimer);
				focusTimer = window.setTimeout(function () {
					closeButton.focus({ preventScroll: true });
				}, reducedMotion ? 0 : 180);
			});
		});
	}

	function finishClose() {
		restoreCard();
		flyout.setAttribute('aria-hidden', 'true');
		panels.forEach(function (panel) {
			panel.classList.remove('is-active');
			panel.setAttribute('aria-hidden', 'true');
		});
		triggers.forEach(function (trigger) {
			trigger.setAttribute('aria-expanded', 'false');
		});

		var returnFocus = lastFocused;
		activeTrigger = null;
		activePanel = null;
		if (returnFocus && typeof returnFocus.focus === 'function') {
			returnFocus.focus({ preventScroll: true });
		}
	}

	function closeFlyout() {
		if (!isOpen) {
			return;
		}

		window.clearTimeout(focusTimer);
		html.classList.remove('cpsn-open', 'cpsn-preparing');
		html.classList.add('cpsn-closing');
		stage.setAttribute('aria-hidden', 'true');
		window.clearTimeout(restoreTimer);
		restoreTimer = window.setTimeout(finishClose, transitionTime + 40);
	}

	function trapFocus(event) {
		if (!isOpen || event.key !== 'Tab') {
			return;
		}

		var focusable = [closeButton].concat(Array.prototype.slice.call(activePanel ? activePanel.querySelectorAll('button:not([disabled])') : []));
		if (!focusable.length) {
			return;
		}

		var first = focusable[0];
		var last = focusable[focusable.length - 1];
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}

	function handleKeydown(event) {
		if (event.key === 'Escape') {
			if (isOpen) {
				event.preventDefault();
				closeFlyout();
			} else if (root.classList.contains('cpsn-mobile-open')) {
				event.preventDefault();
				closeMobileMenu();
				if (mobileToggle) {
					mobileToggle.focus();
				}
			}
			return;
		}

		trapFocus(event);
	}

	positionRoot();
	triggers.forEach(function (trigger) {
		trigger.addEventListener('click', function () {
			openFlyout(trigger);
		});
	});
	closeButton.addEventListener('click', closeFlyout);
	if (mobileToggle) {
		mobileToggle.addEventListener('click', toggleMobileMenu);
	}
	document.addEventListener('keydown', handleKeydown);
	window.addEventListener('resize', function () {
		if (window.innerWidth > 960) {
			closeMobileMenu();
		}
	});
	window.addEventListener('pagehide', function () {
		window.clearTimeout(restoreTimer);
		window.clearTimeout(focusTimer);
	});
}());
