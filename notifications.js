/**
 * PetPal - Notifications System
 * Manages in-app notifications for adoptions, vets, vaccines, orders & bookings.
 */

(function (global) {
  'use strict';

  function getUserNotifications(userId) {
    if (!userId) return [];
    var all = getData('notifications', []);
    return all.filter(function (n) {
      return n.userId === userId || n.userId === 'all';
    });
  }

  function getUnreadCount(userId) {
    return getUserNotifications(userId).filter(function (n) {
      return !n.read;
    }).length;
  }

  function createNotification(payload) {
    if (!payload || !payload.userId) return null;
    var notif = addItem('notifications', {
      id: generateId('notif'),
      userId: payload.userId,
      title: payload.title || 'PetPal Update',
      message: payload.message || '',
      type: payload.type || 'info',
      read: false,
      link: payload.link || 'notifications.html',
      metaKey: payload.metaKey || ''
    });
    if (global.PetPalLayout && global.PetPalLayout.refreshNotificationBell) {
      global.PetPalLayout.refreshNotificationBell();
    }
    return notif;
  }

  function markAsRead(notifId) {
    updateItem('notifications', notifId, { read: true });
    if (global.PetPalLayout && global.PetPalLayout.refreshNotificationBell) {
      global.PetPalLayout.refreshNotificationBell();
    }
  }

  function markAllAsRead(userId) {
    if (!userId) return;
    var all = getData('notifications', []);
    var updated = all.map(function (n) {
      if (n.userId === userId || n.userId === 'all') {
        return Object.assign({}, n, { read: true });
      }
      return n;
    });
    setData('notifications', updated);
    if (global.PetPalLayout && global.PetPalLayout.refreshNotificationBell) {
      global.PetPalLayout.refreshNotificationBell();
    }
  }

  function clearAllNotifications(userId) {
    if (!userId) return;
    var all = getData('notifications', []);
    var remaining = all.filter(function (n) {
      return n.userId !== userId;
    });
    setData('notifications', remaining);
    if (global.PetPalLayout && global.PetPalLayout.refreshNotificationBell) {
      global.PetPalLayout.refreshNotificationBell();
    }
  }

  /**
   * Scans the current owner's pet health records for overdue or upcoming (<= 7 days) vaccines
   * and generates notifications once per vaccine due state.
   */
  function syncVaccinationAlerts(user) {
    if (!user || (user.role !== 'owner' && user.role !== 'adopter')) return;
    var healthPets = getData('health_pets', []).filter(function (p) {
      return p.ownerId === user.id;
    });
    if (!healthPets.length) return;

    var existing = getUserNotifications(user.id);
    var today = new Date();
    today.setHours(0, 0, 0, 0);

    healthPets.forEach(function (pet) {
      (pet.vaccinations || []).forEach(function (vac) {
        if (!vac.nextDue) return;
        var due = new Date(vac.nextDue + 'T00:00:00');
        if (isNaN(due.getTime())) return;
        var diffDays = Math.ceil((due.getTime() - today.getTime()) / 86400000);

        if (diffDays < 0) {
          var overKey = 'vac_overdue_' + pet.id + '_' + vac.id + '_' + vac.nextDue;
          var already = existing.some(function (n) {
            return n.metaKey === overKey || (n.message && n.message.indexOf(vac.vaccine) !== -1 && n.message.indexOf(pet.name) !== -1 && n.title === 'Vaccination Overdue');
          });
          if (!already) {
            createNotification({
              userId: user.id,
              title: 'Vaccination Overdue',
              message: pet.name + '’s ' + vac.vaccine + ' was due on ' + vac.nextDue + '. Please schedule a vet visit.',
              type: 'danger',
              link: 'health.html',
              metaKey: overKey
            });
          }
        } else if (diffDays <= 7) {
          var dueKey = 'vac_soon_' + pet.id + '_' + vac.id + '_' + vac.nextDue;
          var alreadySoon = existing.some(function (n) {
            return n.metaKey === dueKey;
          });
          if (!alreadySoon) {
            createNotification({
              userId: user.id,
              title: 'Vaccination Due Soon',
              message: pet.name + '’s ' + vac.vaccine + ' is due in ' + diffDays + ' day(s) (' + vac.nextDue + ').',
              type: 'warning',
              link: 'health.html',
              metaKey: dueKey
            });
          }
        }
      });
    });
  }

  function getTypeIcon(type) {
    if (type === 'success') return '✅';
    if (type === 'warning') return '⚠️';
    if (type === 'danger') return '🚨';
    return '🔔';
  }

  function initNotificationsPage() {
    var listEl = document.getElementById('notificationsList');
    if (!listEl) return;

    var user = global.PetPalAuth.requireAuth();
    if (!user) return;

    var currentFilter = 'all';
    var filterBtns = document.querySelectorAll('[data-notif-filter]');
    var markAllBtn = document.getElementById('markAllReadBtn');
    var clearAllBtn = document.getElementById('clearAllNotifsBtn');

    function render() {
      var items = getUserNotifications(user.id);
      if (currentFilter === 'unread') {
        items = items.filter(function (n) { return !n.read; });
      }

      var countEl = document.getElementById('notifSummaryCount');
      if (countEl) {
        var unread = getUnreadCount(user.id);
        countEl.textContent = unread + ' unread notification' + (unread === 1 ? '' : 's');
      }

      if (!items.length) {
        listEl.innerHTML =
          '<div class="empty-state card">' +
          '  <div class="empty-icon">🔔</div>' +
          '  <h3>No notifications here</h3>' +
          '  <p>You are all caught up! Alerts for adoptions, appointments, vaccines, and orders appear here.</p>' +
          '</div>';
        return;
      }

      listEl.innerHTML = items.map(function (n) {
        var esc = global.PetPalStorage.escapeHtml;
        return (
          '<div class="notif-page-item card ' + (n.read ? 'is-read' : 'is-unread') + '" data-id="' + esc(n.id) + '">' +
          '  <div class="notif-icon-circle">' + getTypeIcon(n.type) + '</div>' +
          '  <div class="notif-body">' +
          '    <div class="notif-top">' +
          '      <h4>' + esc(n.title) + (!n.read ? ' <span class="badge badge-pending">New</span>' : '') + '</h4>' +
          '      <span class="text-muted text-sm">' + global.PetPalStorage.formatDate(n.createdAt) + '</span>' +
          '    </div>' +
          '    <p>' + esc(n.message) + '</p>' +
          '    <div class="notif-actions">' +
          (n.link ? '<a href="' + esc(n.link) + '" class="btn btn-sm btn-outline">View Details</a>' : '') +
          (!n.read ? '<button type="button" class="btn btn-sm btn-secondary js-mark-read" data-id="' + esc(n.id) + '">Mark as Read</button>' : '') +
          '    </div>' +
          '  </div>' +
          '</div>'
        );
      }).join('');
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        currentFilter = btn.getAttribute('data-notif-filter');
        render();
      });
    });

    if (markAllBtn) {
      markAllBtn.addEventListener('click', function () {
        markAllAsRead(user.id);
        global.PetPalLayout.showToast('All notifications marked as read.', 'success');
        render();
      });
    }

    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', function () {
        clearAllNotifications(user.id);
        global.PetPalLayout.showToast('All notifications cleared.', 'info');
        render();
      });
    }

    listEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-mark-read');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      markAsRead(id);
      render();
    });

    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var user = global.PetPalAuth ? global.PetPalAuth.getCurrentUser() : null;
    if (user) {
      syncVaccinationAlerts(user);
    }
    initNotificationsPage();
  });

  global.PetPalNotifications = {
    getUserNotifications: getUserNotifications,
    getUnreadCount: getUnreadCount,
    createNotification: createNotification,
    markAsRead: markAsRead,
    markAllAsRead: markAllAsRead,
    clearAllNotifications: clearAllNotifications,
    syncVaccinationAlerts: syncVaccinationAlerts,
    getTypeIcon: getTypeIcon
  };
})(window);
