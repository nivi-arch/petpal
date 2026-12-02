/**
 * PetPal - Shared Navbar, Footer, Toast & Image Fallback Layout Module
 */

(function (global) {
  'use strict';

  var PAW_FALLBACK_SVG =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">' +
      '<rect width="400" height="300" fill="#fff0e8"/>' +
      '<text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" font-size="84">🐾</text>' +
      '</svg>'
    );

  // Global capture listener for failed images (no inline onerror needed)
  document.addEventListener(
    'error',
    function (event) {
      var target = event.target;
      if (target && target.tagName === 'IMG' && !target.dataset.fallbackApplied) {
        target.dataset.fallbackApplied = 'true';
        target.src = PAW_FALLBACK_SVG;
        target.classList.add('img-paw-fallback');
      }
    },
    true
  );

  function getCurrentPageName() {
    var path = window.location.pathname;
    var parts = path.split('/');
    var page = parts[parts.length - 1] || 'index.html';
    return page.split('?')[0];
  }

  function getNavLinksForRole(role) {
    if (role === 'admin') {
      return [
        { href: 'admin-dashboard.html', label: 'Admin Panel' },
        { href: 'pets.html', label: 'Pets' },
        { href: 'adopt.html', label: 'Adoptions' },
        { href: 'vets.html', label: 'Vets' },
        { href: 'products.html', label: 'Shop' },
        { href: 'lost-found.html', label: 'Lost & Found' }
      ];
    }
    if (role === 'owner') {
      return [
        { href: 'owner-dashboard.html', label: 'Dashboard' },
        { href: 'pets.html', label: 'Pets' },
        { href: 'health.html', label: 'Health' },
        { href: 'vets.html', label: 'Vets' },
        { href: 'products.html', label: 'Shop' },
        { href: 'lost-found.html', label: 'Lost & Found' }
      ];
    }
    if (role === 'seller') {
      return [
        { href: 'owner-dashboard.html', label: 'Seller Dashboard' },
        { href: 'pets.html', label: 'Pets' },
        { href: 'vets.html', label: 'Vets' },
        { href: 'products.html', label: 'Shop' },
        { href: 'lost-found.html', label: 'Lost & Found' }
      ];
    }
    if (role === 'adopter') {
      return [
        { href: 'index.html', label: 'Home' },
        { href: 'pets.html', label: 'Pets' },
        { href: 'adopt.html', label: 'My Adoptions' },
        { href: 'vets.html', label: 'Vets' },
        { href: 'products.html', label: 'Shop' },
        { href: 'orders.html', label: 'Orders' },
        { href: 'lost-found.html', label: 'Lost & Found' }
      ];
    }
    // Guest links
    return [
      { href: 'index.html', label: 'Home' },
      { href: 'pets.html', label: 'Browse Pets' },
      { href: 'vets.html', label: 'Vet Care' },
      { href: 'products.html', label: 'Shop' },
      { href: 'lost-found.html', label: 'Lost & Found' }
    ];
  }

  function getCartCount() {
    var cart = getData('cart', []);
    return cart.reduce(function (sum, item) {
      return sum + (Number(item.quantity) || 1);
    }, 0);
  }

  function renderNavbar() {
    var container = document.getElementById('navbar-container');
    if (!container) return;

    var user = global.PetPalAuth ? global.PetPalAuth.getCurrentUser() : null;
    var role = user ? user.role : 'guest';
    var currentPage = getCurrentPageName();
    var links = getNavLinksForRole(role);
    var esc = global.PetPalStorage.escapeHtml;

    var linksHtml = links
      .map(function (link) {
        var isActive = currentPage === link.href ? ' active' : '';
        return '<a href="' + link.href + '" class="nav-link' + isActive + '">' + esc(link.label) + '</a>';
      })
      .join('');

    var cartCount = getCartCount();
    var cartHtml =
      '<a href="cart.html" class="nav-icon-btn" title="Shopping Cart" aria-label="Shopping Cart">' +
      '  <span class="nav-icon">🛒</span>' +
      '  <span id="navCartBadge" class="icon-badge' + (cartCount === 0 ? ' hidden' : '') + '">' + cartCount + '</span>' +
      '</a>';

    var authHtml = '';
    if (user) {
      var roleLabel = user.role === 'admin' ? 'Admin' : (user.role === 'owner' ? 'Owner' : (user.role === 'seller' ? 'Seller' : 'Adopter'));
      authHtml =
        '<div class="nav-notif-wrapper">' +
        '  <button type="button" id="navBellBtn" class="nav-icon-btn" title="Notifications" aria-label="Notifications">' +
        '    <span class="nav-icon">🔔</span>' +
        '    <span id="navBellBadge" class="icon-badge hidden">0</span>' +
        '  </button>' +
        '  <div id="navNotifDropdown" class="notif-dropdown hidden">' +
        '    <div class="notif-dropdown-header">' +
        '      <strong>Notifications</strong>' +
        '      <div class="notif-dropdown-controls">' +
        '        <button type="button" id="ddMarkAllRead" class="link-btn">Mark read</button>' +
        '        <button type="button" id="ddClearAll" class="link-btn text-danger">Clear</button>' +
        '      </div>' +
        '    </div>' +
        '    <div id="navNotifList" class="notif-dropdown-list"></div>' +
        '    <div class="notif-dropdown-footer">' +
        '      <a href="notifications.html">View all notifications →</a>' +
        '    </div>' +
        '  </div>' +
        '</div>' +
        '<div class="nav-user-pill">' +
        '  <span class="user-avatar">' + esc(user.name.charAt(0).toUpperCase()) + '</span>' +
        '  <div class="user-meta">' +
        '    <span class="user-name">' + esc(user.name.split(' ')[0]) + '</span>' +
        '    <span class="user-role">' + roleLabel + '</span>' +
        '  </div>' +
        '</div>' +
        '<button type="button" id="navLogoutBtn" class="btn btn-sm btn-outline">Logout</button>';
    } else {
      authHtml =
        '<a href="login.html" class="btn btn-sm btn-outline">Login</a>' +
        '<a href="register.html" class="btn btn-sm btn-primary">Register</a>';
    }

    container.innerHTML =
      '<header class="navbar">' +
      '  <div class="container navbar-inner">' +
      '    <a href="index.html" class="brand">' +
      '      <span class="brand-logo">🐾</span>' +
      '      <span class="brand-text">Pet<span>Pal</span></span>' +
      '    </a>' +
      '    <nav id="mainNavLinks" class="nav-links">' + linksHtml + '</nav>' +
      '    <div class="nav-actions">' +
      '      ' + cartHtml +
      '      ' + authHtml +
      '      <button type="button" id="mobileMenuBtn" class="hamburger-btn" aria-label="Toggle navigation">☰</button>' +
      '    </div>' +
      '  </div>' +
      '</header>';

    bindNavbarEvents(user);
    refreshNotificationBell();
  }

  function bindNavbarEvents(user) {
    var menuBtn = document.getElementById('mobileMenuBtn');
    var navLinks = document.getElementById('mainNavLinks');
    if (menuBtn && navLinks) {
      menuBtn.addEventListener('click', function () {
        navLinks.classList.toggle('open');
      });
    }

    var logoutBtn = document.getElementById('navLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        global.PetPalAuth.logoutUser();
      });
    }

    var bellBtn = document.getElementById('navBellBtn');
    var dropdown = document.getElementById('navNotifDropdown');
    if (bellBtn && dropdown && user) {
      bellBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        dropdown.classList.toggle('hidden');
        renderDropdownNotifications(user.id);
      });

      document.addEventListener('click', function (e) {
        if (!dropdown.classList.contains('hidden') && !dropdown.contains(e.target) && e.target !== bellBtn) {
          dropdown.classList.add('hidden');
        }
      });

      var markAllBtn = document.getElementById('ddMarkAllRead');
      if (markAllBtn) {
        markAllBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          global.PetPalNotifications.markAllAsRead(user.id);
          renderDropdownNotifications(user.id);
        });
      }

      var clearBtn = document.getElementById('ddClearAll');
      if (clearBtn) {
        clearBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          global.PetPalNotifications.clearAllNotifications(user.id);
          renderDropdownNotifications(user.id);
        });
      }

      var listEl = document.getElementById('navNotifList');
      if (listEl) {
        listEl.addEventListener('click', function (e) {
          var item = e.target.closest('[data-notif-id]');
          if (!item) return;
          var notifId = item.getAttribute('data-notif-id');
          var link = item.getAttribute('data-notif-link');
          global.PetPalNotifications.markAsRead(notifId);
          if (link) {
            window.location.href = link;
          } else {
            renderDropdownNotifications(user.id);
          }
        });
      }
    }
  }

  function renderDropdownNotifications(userId) {
    var listEl = document.getElementById('navNotifList');
    if (!listEl || !global.PetPalNotifications) return;

    var items = global.PetPalNotifications.getUserNotifications(userId).slice(0, 6);
    var esc = global.PetPalStorage.escapeHtml;

    if (!items.length) {
      listEl.innerHTML = '<div class="notif-empty">No notifications yet 🐾</div>';
      return;
    }

    listEl.innerHTML = items
      .map(function (n) {
        var icon = global.PetPalNotifications.getTypeIcon(n.type);
        return (
          '<div class="notif-dd-item ' + (n.read ? 'read' : 'unread') + '" data-notif-id="' + esc(n.id) + '" data-notif-link="' + esc(n.link || '') + '">' +
          '  <span class="notif-dd-icon">' + icon + '</span>' +
          '  <div class="notif-dd-text">' +
          '    <div class="notif-dd-title">' + esc(n.title) + '</div>' +
          '    <div class="notif-dd-msg">' + esc(n.message) + '</div>' +
          '  </div>' +
          '</div>'
        );
      })
      .join('');
  }

  function refreshNotificationBell() {
    var badge = document.getElementById('navBellBadge');
    if (!badge || !global.PetPalAuth || !global.PetPalNotifications) return;
    var user = global.PetPalAuth.getCurrentUser();
    if (!user) return;
    var count = global.PetPalNotifications.getUnreadCount(user.id);
    badge.textContent = count > 99 ? '99+' : String(count);
    if (count > 0) {
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function refreshCartBadge() {
    var badge = document.getElementById('navCartBadge');
    if (!badge) return;
    var count = getCartCount();
    badge.textContent = String(count);
    if (count > 0) {
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function renderFooter() {
    var container = document.getElementById('footer-container');
    if (!container) return;

    container.innerHTML =
      '<footer class="footer">' +
      '  <div class="container footer-grid">' +
      '    <div class="footer-brand">' +
      '      <a href="index.html" class="brand">' +
      '        <span class="brand-logo">🐾</span>' +
      '        <span class="brand-text">Pet<span>Pal</span></span>' +
      '      </a>' +
      '      <p>Smart Pet Care & Adoption Platform connecting loving homes, pet owners, trusted vets, and local communities.</p>' +
      '    </div>' +
      '    <div>' +
      '      <h4>Explore</h4>' +
      '      <ul class="footer-links">' +
      '        <li><a href="pets.html">Browse Pets</a></li>' +
      '        <li><a href="adopt.html">Adoption Portal</a></li>' +
      '        <li><a href="products.html">Pet Shop</a></li>' +
      '        <li><a href="lost-found.html">Lost & Found</a></li>' +
      '      </ul>' +
      '    </div>' +
      '    <div>' +
      '      <h4>Pet Care</h4>' +
      '      <ul class="footer-links">' +
      '        <li><a href="health.html">Health & Vaccines</a></li>' +
      '        <li><a href="vets.html">Book a Vet</a></li>' +
      '        <li><a href="orders.html">My Orders</a></li>' +
      '        <li><a href="notifications.html">Notifications</a></li>' +
      '      </ul>' +
      '    </div>' +
      '    <div>' +
      '      <h4>Accounts</h4>' +
      '      <ul class="footer-links">' +
      '        <li><a href="login.html">Login</a></li>' +
      '        <li><a href="register.html">Register</a></li>' +
      '        <li><a href="owner-dashboard.html">Owner Dashboard</a></li>' +
      '        <li><a href="admin-dashboard.html">Admin Dashboard</a></li>' +
      '      </ul>' +
      '    </div>' +
      '  </div>' +
      '  <div class="footer-bottom">' +
      '    <div class="container">' +
      '      <span>© ' + new Date().getFullYear() + ' PetPal – Smart Pet Care & Adoption Platform. Built with plain HTML, CSS & Vanilla JS.</span>' +
      '    </div>' +
      '  </div>' +
      '</footer>';
  }

  function ensureToastContainer() {
    var container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  /**
   * Displays a floating toast notification.
   * @param {string} message
   * @param {'success'|'error'|'warning'|'info'} type
   */
  function showToast(message, type) {
    type = type || 'info';
    var container = ensureToastContainer();
    var toast = document.createElement('div');
    toast.className = 'toast toast-' + type;

    var icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : '🐾';
    toast.innerHTML =
      '<span class="toast-icon">' + icon + '</span>' +
      '<span class="toast-msg">' + global.PetPalStorage.escapeHtml(message) + '</span>';

    container.appendChild(toast);

    setTimeout(function () {
      toast.classList.add('toast-hide');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, 3400);
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderNavbar();
    renderFooter();
  });

  global.PetPalLayout = {
    renderNavbar: renderNavbar,
    renderFooter: renderFooter,
    refreshNotificationBell: refreshNotificationBell,
    refreshCartBadge: refreshCartBadge,
    showToast: showToast,
    PAW_FALLBACK_SVG: PAW_FALLBACK_SVG
  };
})(window);
