=== Page Stack Navigation ===
Tags: navigation, menu, animation, elementor
Requires at least: 6.2
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.4.2
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A WordPress header with animated, three-column page-stack flyouts.

== Description ==

Page Stack Navigation renders a horizontal header on the selected page or across the site, including Elementor Canvas pages. Menu items with children move the page into a stack and open a three-column flyout. Child items and top-level items without children follow their WordPress menu links.

While a flyout is open, the site header disappears and a single close control remains in the top-left corner. Closing reverses the animation, restores the page, and returns keyboard focus to the initiating header button.

Site owners can edit labels, destinations, and hierarchy under Appearance > Menus, and adjust the header and flyout colors under Appearance > Page Stack Navigation.

== Installation ==

1. Upload and activate the plugin.
2. Open Appearance > Page Stack Navigation.
3. Select the display page and the WordPress menu, then enable the header.
4. Manage the navigation through Appearance > Menus.

== Accessibility ==

The flyout uses native buttons, restores focus after closing, traps keyboard focus while open, supports Escape, and respects reduced-motion preferences.

== Changelog ==

= 1.4.2 =
* Reserved existing scrollbar space during the stack animation on desktop.

= 1.4.1 =
* Preserved the visible page and nested scroll positions when opening the stack.
* Coordinated the desktop header, page card, and flyout transitions.
* Displayed menu items with a placeholder URL as plain text until their destination exists.

= 1.4.0 =
* Added page targeting and working WordPress menu links.
* Added focus handling for flyout links, mobile dismissal, and same-page navigation.

= 1.3.1 =
* Scoped button styling so theme-wide button rules cannot alter the navigation controls.

= 1.3.0 =
* Converted header entries into non-navigating flyout triggers.
* Added a unique three-column option set for every header button.
* Hid the site header while the flyout is open and retained only the close control.
* Added a reversible page-stack open and close animation with focus management.

= 1.2.0 =
* Added a plugin-owned horizontal header on all theme and Elementor Canvas pages.

= 1.1.0 =
* Applied transitions to existing theme and Elementor navigation links.

= 1.0.1 =
* Contained the fullscreen menu above the stacked page layers at all viewport sizes.

= 1.0.0 =
* Initial release.
