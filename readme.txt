=== Page Stack Navigation ===
Tags: navigation, menu, animation, elementor
Requires at least: 6.2
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.3.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A global category header with animated, three-column page-stack flyouts.

== Description ==

Page Stack Navigation renders a horizontal category header on every front-end page, including Elementor Canvas layouts. Its header buttons do not navigate. Instead, each button moves the visible page into a dimensional stack and reveals its own three-column option panel.

While a flyout is open, the site header disappears and a single close control remains in the top-left corner. Closing reverses the animation, restores the page, and returns keyboard focus to the initiating header button.

Site owners can build a hierarchical WordPress menu: top-level items become header buttons and direct child items become flyout options. URLs are intentionally ignored in this demonstration release. When no menu exists, seven distinct demonstration categories and option sets are supplied automatically.

== Installation ==

1. Upload and activate the plugin.
2. Open Appearance > Page Stack Navigation.
3. Select a hierarchical WordPress menu or leave the demonstration menu enabled.
4. Manage button and option labels through Appearance > Menus.

== Accessibility ==

The flyout uses native buttons, restores focus after closing, traps keyboard focus while open, supports Escape, and respects reduced-motion preferences.

== Changelog ==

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
