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
	var topbar = root.querySelector('.cpsn__topbar');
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
	var savedNestedScroll = [];
	var restoreTimer = null;
	var lastFocused = null;
	var activePanel = null;
	var previousAttributes = null;
	var pendingAnchor = null;
	var isOpen = false;
	var isClosing = false;

	if (!topbar || !flyout || !closeButton || !stage || !card || !cardContent) {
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
			if (match && !root.contains(match) && !match.contains(root)) {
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

	function recordNestedScroll() {
		var scrolled = [];
		Array.prototype.forEach.call(pageRoot.querySelectorAll('*'), function (element) {
			var top = element.scrollTop;
			var left = element.scrollLeft;
			if (top || left) {
				scrolled.push({ element: element, top: top, left: left });
			}
		});
		return scrolled;
	}

	function restoreNestedScroll() {
		savedNestedScroll.forEach(function (position) {
			position.element.scrollTop = position.top;
			position.element.scrollLeft = position.left;
		});
	}

	function movePage(parent, sibling) {
		if (typeof parent.moveBefore === 'function') {
			parent.moveBefore(pageRoot, sibling);
		} else {
			parent.insertBefore(pageRoot, sibling);
		}
	}

	function prepareCard() {
		pageRoot = queryPageRoot();
		if (!pageRoot) {
			return false;
		}

		savedScrollY = window.scrollY || window.pageYOffset || 0;
		savedNestedScroll = recordNestedScroll();
		originalParent = pageRoot.parentNode;
		originalNextSibling = pageRoot.nextSibling;
		previousAttributes = saveAttributeState(pageRoot);
		var pageBounds = pageRoot.getBoundingClientRect();
		var reserveScrollbar = window.innerWidth > html.clientWidth;

		placeholder = document.createElement('div');
		placeholder.className = 'cpsn__placeholder';
		placeholder.style.height = Math.max(pageRoot.scrollHeight, pageBounds.height) + 'px';
		placeholder.setAttribute('aria-hidden', 'true');
		originalParent.insertBefore(placeholder, pageRoot);

		var rootBackground = window.getComputedStyle(pageRoot).backgroundColor;
		var bodyBackground = window.getComputedStyle(document.body).backgroundColor;
		card.style.backgroundColor = rootBackground && rootBackground !== 'rgba(0, 0, 0, 0)' ? rootBackground : bodyBackground;

		// Match the original viewport so sticky descendants use a real scroll position.
		card.style.setProperty('--cpsn-card-top', Math.max(0, pageBounds.top) + 'px');
		movePage(cardContent, null);
		card.scrollTop = Math.max(0, -pageBounds.top);
		restoreNestedScroll();
		pageRoot.setAttribute('aria-hidden', 'true');
		pageRoot.setAttribute('inert', '');
		html.classList.add('cpsn-has-card');
		html.classList.toggle('cpsn-reserve-scrollbar', reserveScrollbar);
		return true;
	}

	function restoreCard() {
		if (pageRoot && originalParent) {
			var insertionPoint = originalNextSibling && originalNextSibling.parentNode === originalParent ? originalNextSibling : null;
			if (!insertionPoint && placeholder && placeholder.parentNode === originalParent) {
				insertionPoint = placeholder;
			}
			movePage(originalParent, insertionPoint);

			restoreAttributeState(pageRoot, previousAttributes);
		}

		if (placeholder && placeholder.parentNode) {
			placeholder.parentNode.removeChild(placeholder);
		}

		card.scrollTop = 0;
		card.style.removeProperty('--cpsn-card-top');
		card.style.backgroundColor = '';
		html.classList.remove('cpsn-has-card', 'cpsn-preparing', 'cpsn-open', 'cpsn-closing', 'cpsn-lock', 'cpsn-reserve-scrollbar');
		window.scrollTo(0, savedScrollY);
		restoreNestedScroll();

		pageRoot = null;
		savedNestedScroll = [];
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

		activePanel = panel;
		flyout.setAttribute('aria-labelledby', panel.getAttribute('aria-labelledby'));
		return true;
	}

	function openFlyout(trigger) {
		if (isOpen || !activatePanel(trigger)) {
			return;
		}

		lastFocused = root.classList.contains('cpsn-mobile-open') ? mobileToggle : trigger;
		if (!prepareCard()) {
			trigger.setAttribute('aria-expanded', 'false');
			activePanel.classList.remove('is-active');
			activePanel.setAttribute('aria-hidden', 'true');
			return;
		}

		isOpen = true;
		closeMobileMenu();
		topbar.setAttribute('inert', '');
		flyout.removeAttribute('inert');
		flyout.setAttribute('aria-hidden', 'false');
		html.classList.add('cpsn-lock', 'cpsn-preparing');

		window.requestAnimationFrame(function () {
			window.requestAnimationFrame(function () {
				if (isClosing) {
					return;
				}
				html.classList.remove('cpsn-preparing');
				html.classList.add('cpsn-open');
				closeButton.focus({ preventScroll: true });
			});
		});
	}

	function finishClose() {
		if (!isClosing) {
			return;
		}
		window.clearTimeout(restoreTimer);
		restoreTimer = null;
		restoreCard();
		topbar.removeAttribute('inert');
		if (pendingAnchor) {
			jumpTo(pendingAnchor);
		} else if (lastFocused) {
			lastFocused.focus({ preventScroll: true });
		}
		pendingAnchor = null;
		lastFocused = null;
		isClosing = false;
		flyout.setAttribute('inert', '');
		flyout.setAttribute('aria-hidden', 'true');
		panels.forEach(function (panel) {
			panel.classList.remove('is-active');
			panel.setAttribute('aria-hidden', 'true');
		});
		triggers.forEach(function (trigger) {
			trigger.setAttribute('aria-expanded', 'false');
		});

		activePanel = null;
	}

	function closeFlyout() {
		if (!isOpen || isClosing) {
			return;
		}

		isClosing = true;
		html.classList.remove('cpsn-open', 'cpsn-preparing');
		html.classList.add('cpsn-closing');
		window.clearTimeout(restoreTimer);
		restoreTimer = window.setTimeout(finishClose, transitionTime + 40);
	}

	function trapFocus(event) {
		if (!isOpen || event.key !== 'Tab') {
			return;
		}

		var focusable = [closeButton].concat(Array.prototype.slice.call(activePanel ? activePanel.querySelectorAll('a[href], button:not([disabled])') : []));
		var first = focusable[0];
		var last = focusable[focusable.length - 1];
		var outside = !flyout.contains(document.activeElement);
		if (event.shiftKey && (document.activeElement === first || outside)) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && (document.activeElement === last || outside)) {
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

	function jumpTo(anchor) {
		var target = anchor.target;
		var sticky = window.getComputedStyle(target).position === 'sticky';
		var position = target.style.getPropertyValue('position');
		var priority = target.style.getPropertyPriority('position');
		// A pinned project may already be at the top of the viewport. Measure its normal position.
		if (sticky) {
			target.style.setProperty('position', 'relative', 'important');
		}
		var headerOffset = topbar.offsetHeight + (parseFloat(window.getComputedStyle(topbar).top) || 0);
		var top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
		if (sticky) {
			target.style.removeProperty('position');
			if (position) {
				target.style.setProperty('position', position, priority);
			}
		}
		if (window.location.hash !== anchor.hash) {
			window.history.pushState(null, '', anchor.hash);
		}
		window.scrollTo({ top: Math.max(0, top), behavior: reducedMotion ? 'auto' : 'smooth' });

		var destination = target.querySelector('h1, h2, h3') || target;
		if (!destination.hasAttribute('tabindex')) {
			destination.setAttribute('tabindex', '-1');
			destination.addEventListener('blur', function () {
				destination.removeAttribute('tabindex');
			}, { once: true });
		}
		destination.focus({ preventScroll: true });
	}

	function handleLink(event) {
		var link = event.target.closest('a[href]');
		if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') {
			return;
		}
		var url = new URL(link.href, window.location.href);
		if (!url.hash || url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.search !== window.location.search) {
			return;
		}
		var id = url.hash.slice(1);
		try {
			id = decodeURIComponent(id);
		} catch (error) {
			// The unescaped fragment can still be a valid element ID.
		}
		var target = document.getElementById(id);
		if (!target) {
			return;
		}
		event.preventDefault();
		var anchor = { target: target, hash: url.hash };
		if (isOpen) {
			if (!isClosing) {
				pendingAnchor = anchor;
				closeFlyout();
			}
		} else {
			closeMobileMenu();
			jumpTo(anchor);
		}
	}

	positionRoot();
	triggers.forEach(function (trigger) {
		trigger.addEventListener('click', function () {
			openFlyout(trigger);
		});
	});
	closeButton.addEventListener('click', closeFlyout);
	card.addEventListener('transitionend', function (event) {
		if (event.target === card && event.propertyName === 'transform') {
			finishClose();
		}
	});
	root.addEventListener('click', handleLink);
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
	});
}());
