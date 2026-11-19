<?php
/**
 * Plugin Name: Page Stack Navigation
 * Description: A WordPress header with animated, three-column page-stack flyouts.
 * Version:     1.4.2
 * License:     GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: page-stack-navigation
 * Requires at least: 6.2
 * Requires PHP: 7.4
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class CPSN_Page_Stack_Navigation {
	const VERSION    = '1.4.2';
	const OPTION_KEY = 'cpsn_options';
	const MENU_SLUG  = 'cpsn_page_stack';

	private static $rendered = false;

	public static function init() {
		add_action( 'init', array( __CLASS__, 'register_menu_location' ) );
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'enqueue_assets' ) );
		add_action( 'wp_body_open', array( __CLASS__, 'render_interface' ), 5 );
		add_action( 'wp_footer', array( __CLASS__, 'render_interface' ), 1 );
		add_action( 'admin_menu', array( __CLASS__, 'add_settings_page' ) );
		add_action( 'admin_init', array( __CLASS__, 'register_settings' ) );
		add_filter( 'body_class', array( __CLASS__, 'body_classes' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), array( __CLASS__, 'settings_link' ) );
	}

	public static function defaults() {
		return array(
			'enabled'           => '1',
			'menu_id'           => '0',
			'page_id'           => '0',
			'replace_header'    => '1',
			'header_background' => '#ffffff',
			'header_text'       => '#111111',
			'header_accent'     => '#111111',
			'background_color'  => '#17181d',
			'flyout_text'       => '#f5f1e8',
			'flyout_accent'     => '#c8a96b',
			'panel_color'       => '#26272d',
			'duration'          => 520,
			'root_selector'     => 'body > .elementor, body > .wp-site-blocks, body > #page, body > .site, body > main',
		);
	}

	public static function options() {
		$saved = get_option( self::OPTION_KEY, array() );
		return wp_parse_args( is_array( $saved ) ? $saved : array(), self::defaults() );
	}

	public static function register_menu_location() {
		register_nav_menu( self::MENU_SLUG, __( 'Page Stack Header Menu', 'page-stack-navigation' ) );
	}

	private static function should_render( $options ) {
		return ! is_admin() && ! empty( $options['enabled'] ) && ! isset( $_GET['elementor-preview'] )
			&& ( ! absint( $options['page_id'] ) || is_page( absint( $options['page_id'] ) ) );
	}

	public static function body_classes( $classes ) {
		$options = self::options();
		if ( self::should_render( $options ) ) {
			$classes[] = 'cpsn-enabled';
			if ( ! empty( $options['replace_header'] ) ) {
				$classes[] = 'cpsn-replace-theme-header';
			}
		}
		return $classes;
	}

	public static function enqueue_assets() {
		$options = self::options();
		if ( ! self::should_render( $options ) ) {
			return;
		}

		$css_file = plugin_dir_path( __FILE__ ) . 'assets/css/page-stack-navigation.css';
		$js_file  = plugin_dir_path( __FILE__ ) . 'assets/js/page-stack-navigation.js';

		wp_enqueue_style(
			'cpsn-page-stack-navigation',
			plugins_url( 'assets/css/page-stack-navigation.css', __FILE__ ),
			array(),
			file_exists( $css_file ) ? (string) filemtime( $css_file ) : self::VERSION
		);
		wp_enqueue_script(
			'cpsn-page-stack-navigation',
			plugins_url( 'assets/js/page-stack-navigation.js', __FILE__ ),
			array(),
			file_exists( $js_file ) ? (string) filemtime( $js_file ) : self::VERSION,
			true
		);

		$duration  = min( 1200, max( 180, absint( $options['duration'] ) ) );
		$variables = sprintf(
			':root{--cpsn-header-bg:%1$s;--cpsn-header-text:%2$s;--cpsn-header-accent:%3$s;--cpsn-bg:%4$s;--cpsn-flyout-text:%5$s;--cpsn-flyout-accent:%6$s;--cpsn-panel:%7$s;--cpsn-duration:%8$dms;}',
			esc_html( $options['header_background'] ),
			esc_html( $options['header_text'] ),
			esc_html( $options['header_accent'] ),
			esc_html( $options['background_color'] ),
			esc_html( $options['flyout_text'] ),
			esc_html( $options['flyout_accent'] ),
			esc_html( $options['panel_color'] ),
			$duration
		);
		wp_add_inline_style( 'cpsn-page-stack-navigation', $variables );

		wp_localize_script(
			'cpsn-page-stack-navigation',
			'CPSN_DATA',
			array(
				'duration'     => $duration,
				'rootSelector' => sanitize_text_field( $options['root_selector'] ),
			)
		);
	}

	private static function resolve_menu_id( $requested_id ) {
		$requested_id = absint( $requested_id );
		if ( $requested_id && wp_get_nav_menu_object( $requested_id ) ) {
			return $requested_id;
		}

		$locations = get_nav_menu_locations();
		if ( ! empty( $locations[ self::MENU_SLUG ] ) ) {
			return absint( $locations[ self::MENU_SLUG ] );
		}

		$menus = wp_get_nav_menus();
		foreach ( $menus as $menu ) {
			$items = wp_get_nav_menu_items( $menu->term_id );
			if ( ! empty( $items ) ) {
				return absint( $menu->term_id );
			}
		}

		return 0;
	}

	private static function demo_groups() {
		return array(
			array( 'title' => 'Adventure', 'options' => array( 'Mountain Biking', 'Hiking & Trails', 'Alpine Coaster', 'Sightseeing', 'Summer Passes', 'Guided Experiences' ) ),
			array( 'title' => 'Rentals', 'options' => array( 'Bike Rentals', 'Ski Rentals', 'Snowboards', 'Equipment Packages', 'Repair Shop', 'Rental FAQs' ) ),
			array( 'title' => 'Lessons', 'options' => array( 'Private Lessons', 'Group Lessons', 'Kids Programs', 'First Timers', 'Advanced Clinics', 'Meet the Instructors' ) ),
			array( 'title' => 'Lodgings', 'options' => array( 'The Sutton Place', 'Village Condos', 'Cabins & Chalets', 'Pet-Friendly Stays', 'Packages', 'Guest Services' ) ),
			array( 'title' => 'Events', 'options' => array( 'Event Calendar', 'Live Music', 'Festivals', 'Weddings', 'Conferences', 'Community Events' ) ),
			array( 'title' => 'Real Estate', 'options' => array( 'Homes for Sale', 'New Developments', 'Neighbourhoods', 'Ownership Guide', 'Rental Management', 'Contact an Advisor' ) ),
			array( 'title' => 'Plan Your Visit', 'options' => array( 'Getting Here', 'Hours & Operations', 'Maps', 'Dining', 'Weather & Conditions', 'Guest Services' ) ),
		);
	}

	private static function navigation_groups( $menu_id ) {
		$demos = self::demo_groups();
		if ( ! $menu_id ) {
			return $demos;
		}

		$items = wp_get_nav_menu_items( $menu_id );
		if ( empty( $items ) ) {
			return $demos;
		}

		$top_level = array();
		$children  = array();
		foreach ( $items as $item ) {
			$parent = absint( $item->menu_item_parent );
			if ( 0 === $parent ) {
				$top_level[] = $item;
			} else {
				if ( ! isset( $children[ $parent ] ) ) {
					$children[ $parent ] = array();
				}
				$children[ $parent ][] = $item;
			}
		}

		$groups = array();
		foreach ( $top_level as $item ) {
			$groups[] = array(
				'title'   => $item->title,
				'item'    => $item,
				'options' => $children[ $item->ID ] ?? array(),
			);
		}

		return ! empty( $groups ) ? $groups : $demos;
	}

	private static function render_menu_link( $item, $class ) {
		$url = esc_url( $item->url );
		if ( '' === $url || '#' === $url ) {
			printf( '<span class="%s">%s</span>', esc_attr( $class ), esc_html( $item->title ) );
			return;
		}
		?>
		<a class="<?php echo esc_attr( $class ); ?>" href="<?php echo $url; // Escaped above. ?>"<?php if ( '_blank' === $item->target ) : ?> target="_blank" rel="noopener"<?php endif; ?>><?php echo esc_html( $item->title ); ?></a>
		<?php
	}

	public static function render_interface() {
		$options = self::options();
		if ( self::$rendered || ! self::should_render( $options ) ) {
			return;
		}

		self::$rendered = true;
		$menu_id        = self::resolve_menu_id( $options['menu_id'] );
		$groups         = self::navigation_groups( $menu_id );
		?>
		<div id="cpsn-root" class="cpsn" data-cpsn-version="<?php echo esc_attr( self::VERSION ); ?>">
			<header class="cpsn__topbar">
				<div class="cpsn__topbar-inner">
					<div class="cpsn__brand">
						<?php if ( has_custom_logo() ) : ?>
							<?php echo wp_kses_post( get_custom_logo() ); ?>
						<?php else : ?>
							<a class="cpsn__brand-link" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php echo esc_html( get_bloginfo( 'name' ) ); ?></a>
						<?php endif; ?>
					</div>

					<nav id="cpsn-trigger-menu" class="cpsn__trigger-nav" aria-label="<?php esc_attr_e( 'Main navigation', 'page-stack-navigation' ); ?>">
						<ul class="cpsn__trigger-list">
							<?php foreach ( $groups as $index => $group ) : ?>
								<li>
									<?php if ( ! empty( $group['options'] ) ) : ?>
										<button type="button" class="cpsn__trigger" aria-haspopup="dialog" aria-expanded="false" aria-controls="cpsn-panel-<?php echo esc_attr( $index ); ?>" data-cpsn-panel="cpsn-panel-<?php echo esc_attr( $index ); ?>"><?php echo esc_html( $group['title'] ); ?></button>
									<?php else : ?>
										<?php self::render_menu_link( $group['item'], 'cpsn__nav-link' ); ?>
									<?php endif; ?>
								</li>
							<?php endforeach; ?>
						</ul>
					</nav>

					<button class="cpsn__mobile-toggle" type="button" aria-controls="cpsn-trigger-menu" aria-expanded="false" aria-label="<?php esc_attr_e( 'Open navigation', 'page-stack-navigation' ); ?>" data-open-label="<?php esc_attr_e( 'Open navigation', 'page-stack-navigation' ); ?>" data-close-label="<?php esc_attr_e( 'Close navigation', 'page-stack-navigation' ); ?>">
						<span></span><span></span><span></span>
					</button>
				</div>
			</header>

			<div class="cpsn__backdrop" aria-hidden="true"></div>
			<div class="cpsn__flyout" role="dialog" aria-modal="true" aria-label="<?php esc_attr_e( 'Navigation', 'page-stack-navigation' ); ?>" aria-hidden="true" inert>
				<button class="cpsn__close" type="button" aria-label="<?php esc_attr_e( 'Close menu', 'page-stack-navigation' ); ?>"><span></span><span></span></button>
				<div class="cpsn__flyout-shell">
					<?php foreach ( $groups as $index => $group ) : ?>
						<?php if ( empty( $group['options'] ) ) : ?>
							<?php continue; ?>
						<?php endif; ?>
						<section id="cpsn-panel-<?php echo esc_attr( $index ); ?>" class="cpsn__flyout-panel" aria-hidden="true" aria-labelledby="cpsn-panel-title-<?php echo esc_attr( $index ); ?>">
							<p class="cpsn__eyebrow"><?php esc_html_e( 'Explore', 'page-stack-navigation' ); ?></p>
							<h2 id="cpsn-panel-title-<?php echo esc_attr( $index ); ?>" class="cpsn__flyout-title"><?php echo esc_html( $group['title'] ); ?></h2>
							<div class="cpsn__option-grid">
								<?php foreach ( $group['options'] as $option ) : ?>
									<?php if ( is_object( $option ) ) : ?>
										<?php self::render_menu_link( $option, 'cpsn__option' ); ?>
									<?php else : ?>
										<span class="cpsn__option"><?php echo esc_html( $option ); ?></span>
									<?php endif; ?>
								<?php endforeach; ?>
							</div>
						</section>
					<?php endforeach; ?>
				</div>
			</div>

			<div class="cpsn__stage" aria-hidden="true">
				<div class="cpsn__stack-layer cpsn__stack-layer--back"></div>
				<div class="cpsn__stack-layer cpsn__stack-layer--middle"></div>
				<div class="cpsn__card"><div class="cpsn__card-content"></div></div>
			</div>
		</div>
		<?php
	}

	public static function add_settings_page() {
		add_theme_page(
			__( 'Page Stack Navigation', 'page-stack-navigation' ),
			__( 'Page Stack Navigation', 'page-stack-navigation' ),
			'manage_options',
			'page-stack-navigation',
			array( __CLASS__, 'render_settings_page' )
		);
	}

	public static function register_settings() {
		register_setting(
			'cpsn_settings_group',
			self::OPTION_KEY,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( __CLASS__, 'sanitize_options' ),
				'default'           => self::defaults(),
			)
		);
	}

	public static function sanitize_options( $input ) {
		$defaults = self::defaults();
		$input    = is_array( $input ) ? $input : array();

		return array(
			'enabled'           => empty( $input['enabled'] ) ? '0' : '1',
			'menu_id'           => isset( $input['menu_id'] ) ? (string) absint( $input['menu_id'] ) : '0',
			'page_id'           => isset( $input['page_id'] ) ? (string) absint( $input['page_id'] ) : '0',
			'replace_header'    => empty( $input['replace_header'] ) ? '0' : '1',
			'header_background' => self::sanitize_color( $input['header_background'] ?? '', $defaults['header_background'] ),
			'header_text'       => self::sanitize_color( $input['header_text'] ?? '', $defaults['header_text'] ),
			'header_accent'     => self::sanitize_color( $input['header_accent'] ?? '', $defaults['header_accent'] ),
			'background_color'  => self::sanitize_color( $input['background_color'] ?? '', $defaults['background_color'] ),
			'flyout_text'       => self::sanitize_color( $input['flyout_text'] ?? '', $defaults['flyout_text'] ),
			'flyout_accent'     => self::sanitize_color( $input['flyout_accent'] ?? '', $defaults['flyout_accent'] ),
			'panel_color'       => self::sanitize_color( $input['panel_color'] ?? '', $defaults['panel_color'] ),
			'duration'          => min( 1200, max( 180, absint( $input['duration'] ?? $defaults['duration'] ) ) ),
			'root_selector'     => isset( $input['root_selector'] ) ? sanitize_text_field( $input['root_selector'] ) : $defaults['root_selector'],
		);
	}

	private static function sanitize_color( $value, $fallback ) {
		$color = sanitize_hex_color( $value );
		return $color ? $color : $fallback;
	}

	public static function settings_link( $links ) {
		array_unshift(
			$links,
			sprintf( '<a href="%s">%s</a>', esc_url( admin_url( 'themes.php?page=page-stack-navigation' ) ), esc_html__( 'Settings', 'page-stack-navigation' ) )
		);
		return $links;
	}

	public static function render_settings_page() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}

		$options = self::options();
		$menus   = wp_get_nav_menus();
		?>
		<div class="wrap">
			<h1><?php esc_html_e( 'Page Stack Navigation', 'page-stack-navigation' ); ?></h1>
			<p><?php esc_html_e( 'Menu items with children open a three-column flyout. Child items and top-level items without children link to their menu URLs.', 'page-stack-navigation' ); ?></p>
			<p><a class="button" href="<?php echo esc_url( admin_url( 'nav-menus.php?action=edit&menu=0' ) ); ?>"><?php esc_html_e( 'Manage menu structure', 'page-stack-navigation' ); ?></a></p>

			<form method="post" action="options.php">
				<?php settings_fields( 'cpsn_settings_group' ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><?php esc_html_e( 'Status', 'page-stack-navigation' ); ?></th>
						<td><label><input type="checkbox" name="<?php echo esc_attr( self::OPTION_KEY ); ?>[enabled]" value="1" <?php checked( $options['enabled'], '1' ); ?>> <?php esc_html_e( 'Enable the header and flyouts', 'page-stack-navigation' ); ?></label></td>
					</tr>
					<tr>
						<th scope="row"><label for="cpsn-page-id"><?php esc_html_e( 'Display on', 'page-stack-navigation' ); ?></label></th>
						<td><?php wp_dropdown_pages( array( 'id' => 'cpsn-page-id', 'name' => self::OPTION_KEY . '[page_id]', 'selected' => absint( $options['page_id'] ), 'show_option_none' => __( 'Entire site', 'page-stack-navigation' ), 'option_none_value' => '0' ) ); ?></td>
					</tr>
					<tr>
						<th scope="row"><label for="cpsn-menu-id"><?php esc_html_e( 'Header menu', 'page-stack-navigation' ); ?></label></th>
						<td>
							<select id="cpsn-menu-id" name="<?php echo esc_attr( self::OPTION_KEY ); ?>[menu_id]">
								<option value="0" <?php selected( absint( $options['menu_id'] ), 0 ); ?>><?php esc_html_e( 'Automatic / demonstration menu', 'page-stack-navigation' ); ?></option>
								<?php foreach ( $menus as $menu ) : ?>
									<option value="<?php echo esc_attr( $menu->term_id ); ?>" <?php selected( absint( $options['menu_id'] ), absint( $menu->term_id ) ); ?>><?php echo esc_html( $menu->name ); ?></option>
								<?php endforeach; ?>
							</select>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Theme header', 'page-stack-navigation' ); ?></th>
						<td><label><input type="checkbox" name="<?php echo esc_attr( self::OPTION_KEY ); ?>[replace_header]" value="1" <?php checked( $options['replace_header'], '1' ); ?>> <?php esc_html_e( 'Hide the theme or Elementor header to prevent a duplicate menu', 'page-stack-navigation' ); ?></label></td>
					</tr>
					<?php self::render_color_row( 'header_background', __( 'Header background', 'page-stack-navigation' ), $options ); ?>
					<?php self::render_color_row( 'header_text', __( 'Header text', 'page-stack-navigation' ), $options ); ?>
					<?php self::render_color_row( 'header_accent', __( 'Header accent', 'page-stack-navigation' ), $options ); ?>
					<?php self::render_color_row( 'background_color', __( 'Flyout background', 'page-stack-navigation' ), $options ); ?>
					<?php self::render_color_row( 'flyout_text', __( 'Flyout text', 'page-stack-navigation' ), $options ); ?>
					<?php self::render_color_row( 'flyout_accent', __( 'Flyout accent', 'page-stack-navigation' ), $options ); ?>
					<?php self::render_color_row( 'panel_color', __( 'Stack layer color', 'page-stack-navigation' ), $options ); ?>
					<tr>
						<th scope="row"><label for="cpsn-duration"><?php esc_html_e( 'Animation duration', 'page-stack-navigation' ); ?></label></th>
						<td><input id="cpsn-duration" type="number" min="180" max="1200" step="10" name="<?php echo esc_attr( self::OPTION_KEY ); ?>[duration]" value="<?php echo esc_attr( $options['duration'] ); ?>"> ms</td>
					</tr>
					<tr>
						<th scope="row"><label for="cpsn-root-selector"><?php esc_html_e( 'Animated page selector', 'page-stack-navigation' ); ?></label></th>
						<td><input class="large-text code" id="cpsn-root-selector" name="<?php echo esc_attr( self::OPTION_KEY ); ?>[root_selector]" value="<?php echo esc_attr( $options['root_selector'] ); ?>"></td>
					</tr>
				</table>
				<?php submit_button(); ?>
			</form>
		</div>
		<?php
	}

	private static function render_color_row( $key, $label, $options ) {
		?>
		<tr>
			<th scope="row"><label for="cpsn-<?php echo esc_attr( $key ); ?>"><?php echo esc_html( $label ); ?></label></th>
			<td><input id="cpsn-<?php echo esc_attr( $key ); ?>" type="color" name="<?php echo esc_attr( self::OPTION_KEY ); ?>[<?php echo esc_attr( $key ); ?>]" value="<?php echo esc_attr( $options[ $key ] ); ?>"></td>
		</tr>
		<?php
	}
}

CPSN_Page_Stack_Navigation::init();
