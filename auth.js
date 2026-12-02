/**
 * PetPal - Authentication, Registration & Role Access Control
 */

(function (global) {
  'use strict';

  var SESSION_KEY = 'current_user';

  function getCurrentUser() {
    var sessionUser = getData(SESSION_KEY, null);
    if (!sessionUser) return null;
    var users = getData('users', []);
    var live = users.find(function (u) { return u.id === sessionUser.id; });
    if (!live || live.blocked || live.status === 'Blocked') {
      localStorage.removeItem('petpal_' + SESSION_KEY);
      return null;
    }
    return sessionUser;
  }

  function setCurrentUser(user) {
    if (!user) {
      localStorage.removeItem('petpal_' + SESSION_KEY);
      return;
    }
    var safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || '',
      city: user.city || ''
    };
    setData(SESSION_KEY, safeUser);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  function registerUser(payload) {
    var name = String(payload.name || '').trim();
    var email = String(payload.email || '').trim().toLowerCase();
    var password = String(payload.password || '');
    var allowedRegRoles = ['owner', 'seller', 'adopter'];
    var role = allowedRegRoles.indexOf(payload.role) !== -1 ? payload.role : '';
    var phone = String(payload.phone || '').trim();
    var city = String(payload.city || '').trim();

    if (name.length < 2) {
      return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
    }
    if (!isValidEmail(email)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }
    if (!role) {
      return { ok: false, error: 'Please select a valid role (Pet Owner, Seller, or Adopter/Buyer).' };
    }

    var users = getData('users', []);
    var duplicate = users.some(function (u) {
      return u.email && u.email.toLowerCase() === email;
    });
    if (duplicate) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    var newUser = addItem('users', {
      id: generateId('user'),
      name: name,
      email: email,
      password: password,
      role: role,
      phone: phone,
      city: city,
      status: 'Active',
      blocked: false
    });

    setCurrentUser(newUser);
    return { ok: true, user: getCurrentUser() };
  }

  function loginUser(email, password) {
    var cleanEmail = String(email || '').trim().toLowerCase();
    var rawPass = String(password || '');

    if (!isValidEmail(cleanEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (!rawPass) {
      return { ok: false, error: 'Please enter your password.' };
    }

    var users = getData('users', []);
    var found = users.find(function (u) {
      return u.email && u.email.toLowerCase() === cleanEmail && u.password === rawPass;
    });

    if (!found) {
      return { ok: false, error: 'Invalid email or password.' };
    }

    if (found.blocked || found.status === 'Blocked') {
      return { ok: false, error: 'Your account has been blocked by the admin.' };
    }

    setCurrentUser(found);
    return { ok: true, user: getCurrentUser() };
  }

  function logoutUser() {
    setCurrentUser(null);
    if (global.PetPalLayout && global.PetPalLayout.showToast) {
      global.PetPalLayout.showToast('You have been logged out.', 'info');
    }
    setTimeout(function () {
      window.location.href = 'login.html';
    }, 250);
  }

  function getHomeForRole(role) {
    if (role === 'admin') return 'admin-dashboard.html';
    if (role === 'owner' || role === 'seller') return 'owner-dashboard.html';
    return 'pets.html';
  }

  /**
   * Guards a page by requiring authentication and optional role membership.
   * @param {Array<string>} allowedRoles
   * @returns {Object|null} currentUser if allowed, null if redirected
   */
  function requireAuth(allowedRoles) {
    var user = getCurrentUser();
    if (!user) {
      sessionStorage.setItem('petpal_redirect_after_login', window.location.href);
      window.location.href = 'login.html?reason=auth';
      return null;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && allowedRoles.indexOf(user.role) === -1) {
      var target = getHomeForRole(user.role);
      var main = document.querySelector('main') || document.body;
      main.innerHTML =
        '<section class="container page-section">' +
        '  <div class="empty-state card">' +
        '    <div class="empty-icon">🔒</div>' +
        '    <h2>Access Restricted</h2>' +
        '    <p>This page is only accessible to ' + allowedRoles.join(' / ') + ' accounts.</p>' +
        '    <a href="' + target + '" class="btn btn-primary">Go to Your Dashboard</a>' +
        '  </div>' +
        '</section>';
      return null;
    }
    return user;
  }

  function initLoginPage() {
    var form = document.getElementById('loginForm');
    if (!form) return;

    var user = getCurrentUser();
    if (user) {
      window.location.href = getHomeForRole(user.role);
      return;
    }

    var params = new URLSearchParams(window.location.search);
    var errBox = document.getElementById('loginError');
    if (params.get('reason') === 'auth' && errBox) {
      errBox.textContent = 'Please sign in to access that page.';
      errBox.classList.remove('hidden');
    }

    var demoBtns = document.querySelectorAll('[data-demo-email]');
    demoBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.getElementById('loginEmail').value = btn.getAttribute('data-demo-email');
        document.getElementById('loginPassword').value = btn.getAttribute('data-demo-password');
        if (errBox) errBox.classList.add('hidden');
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = document.getElementById('loginEmail').value;
      var password = document.getElementById('loginPassword').value;
      var result = loginUser(email, password);

      if (!result.ok) {
        if (errBox) {
          errBox.textContent = result.error;
          errBox.classList.remove('hidden');
        }
        return;
      }

      if (global.PetPalLayout && global.PetPalLayout.showToast) {
        global.PetPalLayout.showToast('Welcome back, ' + result.user.name + '!', 'success');
      }

      var redirect = sessionStorage.getItem('petpal_redirect_after_login');
      sessionStorage.removeItem('petpal_redirect_after_login');
      setTimeout(function () {
        if (redirect && redirect.indexOf('login.html') === -1 && redirect.indexOf('register.html') === -1) {
          window.location.href = redirect;
        } else {
          window.location.href = getHomeForRole(result.user.role);
        }
      }, 300);
    });
  }

  function initRegisterPage() {
    var form = document.getElementById('registerForm');
    if (!form) return;

    var user = getCurrentUser();
    if (user) {
      window.location.href = getHomeForRole(user.role);
      return;
    }

    var errBox = document.getElementById('registerError');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPassword').value,
        role: document.getElementById('regRole').value,
        city: document.getElementById('regCity').value,
        phone: document.getElementById('regPhone').value
      };

      var result = registerUser(payload);
      if (!result.ok) {
        if (errBox) {
          errBox.textContent = result.error;
          errBox.classList.remove('hidden');
        }
        return;
      }

      if (global.PetPalNotifications) {
        var roleLabel = result.user.role === 'owner' ? 'Pet Owner' : (result.user.role === 'seller' ? 'Seller' : 'Adopter/Buyer');
        global.PetPalNotifications.createNotification({
          userId: result.user.id,
          title: 'Welcome to PetPal!',
          message: 'Your ' + roleLabel + ' account is ready.',
          type: 'success',
          link: getHomeForRole(result.user.role)
        });
      }

      if (global.PetPalLayout && global.PetPalLayout.showToast) {
        global.PetPalLayout.showToast('Account created successfully!', 'success');
      }

      setTimeout(function () {
        window.location.href = getHomeForRole(result.user.role);
      }, 350);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initLoginPage();
    initRegisterPage();
  });

  global.PetPalAuth = {
    getCurrentUser: getCurrentUser,
    registerUser: registerUser,
    loginUser: loginUser,
    logoutUser: logoutUser,
    requireAuth: requireAuth,
    getHomeForRole: getHomeForRole
  };
})(window);
