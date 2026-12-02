/**
 * PetPal - Lost & Found Pets Community Board
 */

(function (global) {
  'use strict';

  function initLostFoundPage() {
    var grid = document.getElementById('lostFoundGrid');
    if (!grid) return;

    var user = global.PetPalAuth.getCurrentUser();
    var searchInput = document.getElementById('lfSearchInput');
    var statusFilter = document.getElementById('lfStatusFilter');
    var cityFilter = document.getElementById('lfCityFilter');
    var form = document.getElementById('lostFoundForm');
    var authHint = document.getElementById('lfAuthHint');

    if (authHint) {
      if (user) {
        authHint.classList.add('hidden');
      } else {
        authHint.classList.remove('hidden');
      }
    }

    function populateCities() {
      if (!cityFilter) return;
      var posts = getData('lostfound', []);
      var seen = {};
      var cities = [];
      posts.forEach(function (p) {
        if (p.city && !seen[p.city]) {
          seen[p.city] = true;
          cities.push(p.city);
        }
      });
      cities.sort();
      var prev = cityFilter.value;
      var esc = global.PetPalStorage.escapeHtml;
      cityFilter.innerHTML = '<option value="all">All Cities</option>' +
        cities.map(function (c) {
          return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
        }).join('');
      if (prev && seen[prev]) cityFilter.value = prev;
    }

    function renderPosts() {
      var posts = getData('lostfound', []);
      var q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      var status = statusFilter ? statusFilter.value : 'all';
      var city = cityFilter ? cityFilter.value : 'all';
      var esc = global.PetPalStorage.escapeHtml;

      var filtered = posts.filter(function (p) {
        if (status !== 'all' && p.status !== status) return false;
        if (city !== 'all' && p.city !== city) return false;
        if (q) {
          var hay = (p.petName + ' ' + p.description + ' ' + p.city + ' ' + p.petType).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (!filtered.length) {
        grid.innerHTML =
          '<div class="empty-state card grid-full">' +
          '  <div class="empty-icon">🔍</div>' +
          '  <h3>No lost or found posts match</h3>' +
          '  <p>Try clearing your filters or check back later.</p>' +
          '</div>';
        return;
      }

      grid.innerHTML = filtered.map(function (post) {
        var badgeCls = post.status === 'Resolved'
          ? 'badge-approved'
          : (post.status === 'Lost' ? 'badge-rejected' : 'badge-info');
        var canResolve = user && (user.id === post.userId || user.role === 'admin') && post.status !== 'Resolved';

        return (
          '<article class="card lf-card">' +
          '  <div class="card-img-wrap">' +
          '    <img src="' + esc(post.image || '') + '" alt="' + esc(post.petName) + '" class="card-img" loading="lazy">' +
          '    <span class="badge ' + badgeCls + ' card-badge-top">' + esc(post.status) + '</span>' +
          '    <span class="badge badge-type card-badge-bottom">' + esc(post.petType || 'Pet') + '</span>' +
          '  </div>' +
          '  <div class="card-body">' +
          '    <h3>' + esc(post.petName) + '</h3>' +
          '    <div class="pet-meta">' +
          '      <span>📍 ' + esc(post.city) + '</span>' +
          '      <span>📅 ' + global.PetPalStorage.formatDate(post.date || post.createdAt) + '</span>' +
          '    </div>' +
          '    <p class="text-sm">' + esc(post.description) + '</p>' +
          '    <div class="lf-contact">' +
          '      <strong>Contact:</strong> ' + esc(post.contact) +
          '    </div>' +
          '    <div class="lf-footer">' +
          '      <span class="text-xs text-muted">Posted by ' + esc(post.userName || 'Community Member') + '</span>' +
          (canResolve
            ? '<button type="button" class="btn btn-sm btn-success js-resolve-lf" data-id="' + esc(post.id) + '">Mark as Resolved</button>'
            : '') +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      }).join('');
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!user) {
          sessionStorage.setItem('petpal_redirect_after_login', window.location.href);
          global.PetPalLayout.showToast('Please login to post a lost or found pet alert.', 'warning');
          setTimeout(function () {
            window.location.href = 'login.html?reason=auth';
          }, 500);
          return;
        }

        var status = document.getElementById('lfStatus').value;
        var petName = document.getElementById('lfPetName').value.trim();
        var petType = document.getElementById('lfPetType').value;
        var city = document.getElementById('lfCity').value.trim();
        var contact = document.getElementById('lfContact').value.trim();
        var image = document.getElementById('lfImage').value.trim();
        var description = document.getElementById('lfDescription').value.trim();

        if (!petName || !city || !contact || !description) {
          global.PetPalLayout.showToast('Please fill in all required fields.', 'error');
          return;
        }

        addItem('lostfound', {
          id: generateId('lf'),
          petName: petName,
          petType: petType,
          status: status,
          image: image || 'https://placehold.co/600x400/fff0e8/ff7a45?text=' + encodeURIComponent(status + ': ' + petName),
          description: description,
          city: city,
          contact: contact,
          date: new Date().toISOString().split('T')[0],
          userId: user.id,
          userName: user.name
        });

        form.reset();
        populateCities();
        renderPosts();
        global.PetPalLayout.showToast(status + ' pet post published!', 'success');
      });
    }

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-resolve-lf');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      updateItem('lostfound', id, { status: 'Resolved' });
      global.PetPalLayout.showToast('Post marked as Resolved! Glad the pet is safe.', 'success');
      renderPosts();
    });

    [searchInput, statusFilter, cityFilter].forEach(function (el) {
      if (!el) return;
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderPosts);
    });

    populateCities();
    renderPosts();
  }

  document.addEventListener('DOMContentLoaded', initLostFoundPage);
})(window);
