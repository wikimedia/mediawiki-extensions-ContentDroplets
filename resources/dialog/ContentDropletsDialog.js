ext.contentdroplets.ui.ContentDropletsDialog = function () {
	// Parent constructor
	ext.contentdroplets.ui.ContentDropletsDialog.super.apply( this, arguments );

	this.onKeyDown = this.onKeyDown.bind( this );
	this.$element.addClass( 'contentdroplets-dialog' );
};

OO.inheritClass( ext.contentdroplets.ui.ContentDropletsDialog, OO.ui.ProcessDialog );

ext.contentdroplets.ui.ContentDropletsDialog.static.name = 'contentdroplet-dialog';

ext.contentdroplets.ui.ContentDropletsDialog.static.title = mw.message( 'contentdroplet-droplets-dialog-title' ).plain();

ext.contentdroplets.ui.ContentDropletsDialog.static.size = 'larger';

ext.contentdroplets.ui.ContentDropletsDialog.static.padded = true;

ext.contentdroplets.ui.ContentDropletsDialog.static.scrollable = false;

ext.contentdroplets.ui.ContentDropletsDialog.static.actions = [
	{
		title: mw.message( 'contentdroplet-dialog-action-close' ).plain(),
		icon: 'close',
		flags: 'safe'
	},
	{
		label: mw.message( 'contentdroplet-dialog-action-insert' ).plain(),
		action: 'insert',
		flags: [ 'primary', 'progressive' ]
	}
];

ext.contentdroplets.ui.ContentDropletsDialog.prototype.initialize = function () {
	// Parent method
	ext.contentdroplets.ui.ContentDropletsDialog.super.prototype.initialize.call( this );
	this.pushPending();
	this.content = new ext.contentdroplets.ui.ContentDropletPanel();
	this.content.connect( this, {
		dropletsAdded: function () {
			this.popPending();
			// select menu item after pages are added
			this.content.bookletLayout.outlineSelectWidget.selectItemByData( 'featured' );
		},
		dropletSelected: function ( selected ) {
			this.actions.setAbilities( { insert: !!selected } );
		}
	} );
	this.content.init();
	this.$body.append( this.content.$element );

	this.tabIndexScope = new ve.ui.TabIndexScope( {
		root: this.$content
	} );
};

ext.contentdroplets.ui.ContentDropletsDialog.prototype.getActionProcess = function ( action ) {
	let droplet, content, command;
	if ( action === 'insert' ) {
		return new OO.ui.Process( function () {
			droplet = this.content.selectedDroplet.getDropletObject();
			if ( droplet.getVeInsertCommand() &&
				ve.ui.commandRegistry.lookup( droplet.getVeInsertCommand() ) ) {
				ve.init.target.getSurface().executeCommand( droplet.getVeInsertCommand() );
			} else {
				content = droplet.getContent();
				command = new ve.ui.Command( 'dropletinsert', 'content', 'insert', {
					// Content to insert | do not annotate | collapse to end
					args: [ content, false, true ],
					supportedSelections: [ 'linear' ]
				} );
				ve.ui.wikitextCommandRegistry.register( command );
				ve.init.target.getSurface().executeCommand( 'dropletinsert' );
				ve.ui.wikitextCommandRegistry.unregister( 'dropletinsert' );
			}
			// necessary for accessibility with tabs of the following inspector
			ve.init.target.getSurface().getModel().getFragment().adjustLinearSelection( -1 );
			this.close( { action: action } );
		}, this );
	}
	return ext.contentdroplets.ui.ContentDropletsDialog.super.prototype.getActionProcess.call(
		this, action
	);
};

ext.contentdroplets.ui.ContentDropletsDialog.prototype.getBodyHeight = function () {
	// eslint-disable-next-line no-jquery/no-class-state
	if ( !this.$errors.hasClass( 'oo-ui-element-hidden' ) ) {
		return this.$element.find( '.oo-ui-processDialog-errors' )[ 0 ].scrollHeight;
	}
	return 480;
};

ext.contentdroplets.ui.ContentDropletsDialog.prototype.getSetupProcess = function ( data ) {
	return ext.contentdroplets.ui.ContentDropletsDialog.super.prototype.getSetupProcess.call(
		this, data
	).next( function () {
		this.content.resetSearch();
	}, this );
};

/**
 * Focus the search widget when the user types a character when nothing else is focused
 *
 * @param {KeyboardEvent} event
 */
ext.contentdroplets.ui.ContentDropletsDialog.prototype.onKeyDown = function ( event ) {
	if ( !this.manager ||
		this.manager.getCurrentWindow() !== this ||
		!this.content.searchWidget ||
		!this.content.searchWidget.isVisible() ||
		![ document.body, this.$frame[ 0 ], this.$content[ 0 ] ].includes( document.activeElement ) ||
		!event.key ) {
		return;
	}
	const isPaste = ( event.ctrlKey || event.metaKey ) && event.key.toLowerCase() === 'v';
	const isPrintable = [ ...event.key ].length === 1;
	// AltGr is reported as Ctrl+Alt on Windows, and must not count as a shortcut modifier
	const hasShortcutModifier = !event.getModifierState( 'AltGraph' ) &&
		( event.ctrlKey || event.metaKey || event.altKey );

	if ( event.isComposing || !( isPaste || ( isPrintable && !hasShortcutModifier ) ) ) {
		return;
	}
	this.content.searchWidget.focus();
	if ( !isPaste ) {
		this.content.searchWidget.moveCursorToEnd();
	}
};

ext.contentdroplets.ui.ContentDropletsDialog.prototype.getReadyProcess = function ( data ) {
	return ext.contentdroplets.ui.ContentDropletsDialog.super.prototype.getReadyProcess.call(
		this, data
	).next( function () {
		document.removeEventListener( 'keydown', this.onKeyDown );
		document.addEventListener( 'keydown', this.onKeyDown );
	}, this );
};

ext.contentdroplets.ui.ContentDropletsDialog.prototype.getHoldProcess = function ( data ) {
	return ext.contentdroplets.ui.ContentDropletsDialog.super.prototype.getHoldProcess.call(
		this, data
	).next( function () {
		document.removeEventListener( 'keydown', this.onKeyDown );
	}, this );
};

/* Registration */
ve.ui.windowFactory.register( ext.contentdroplets.ui.ContentDropletsDialog );
